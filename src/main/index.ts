import { app, BrowserWindow, dialog, ipcMain, protocol } from 'electron'
import { basename, extname, join, relative } from 'node:path'
import { existsSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { loadSettings, saveSettings } from './config'
import { scanFile, scanImagesDetailed, toImageEntry, withAddedAt } from './scanner'
import type { ScannedImage } from './scanner'
import { LibraryIndex, type IndexedFile, type StoredEntry } from './libraryIndex'
import { stableId } from './files'
import {
  setRegistry,
  getSourcePath,
  isValidImageId,
  replaceSource,
  registerSource,
  unregisterSource
} from './registry'
import { watchLibrary, type LibraryWatcher } from './libraryWatcher'
import { createRemovalGrace } from './removalGrace'
import { renameToMatchMetadata } from './renameImage'
import {
  closeMetadataReader,
  readImageMetadata,
  writeFavorite,
  writeMetadata,
  writeMissingFromFilename
} from './metadata'
import { backfillMetadataFor } from './metadataBackfillRequest'
import { writeMetadataFor } from './metadataWriteRequest'
import { setFavoriteFor } from './favoriteRequest'
import { FavoriteCache } from './favoriteCache'
import { VocabularyCache } from './vocabularyCache'
import { warmCatalog } from './catalogWarmup'
import { registerImageProtocol, registerThumbProtocol } from './protocol'
import { IPC } from '../shared/types'
import type {
  Settings,
  ChooseResult,
  ImageCatalog,
  CatalogUpdate,
  ImageEntry,
  ImageMetadata,
  LibraryUpdate,
  MetadataWriteResult,
  Vocabulary
} from '../shared/types'

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'thumb',
    privileges: { secure: true, stream: true }
  },
  {
    scheme: 'image',
    privileges: { secure: true, stream: true }
  }
])

// Une seule instance à la fois : relancer l'application (ou `npm run dev`)
// ramène la fenêtre existante au premier plan au lieu d'empiler les processus.
const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
}

function defaultSourceFolder(): string {
  const oeuvres = join(app.getAppPath(), 'oeuvres')
  return existsSync(oeuvres) ? oeuvres : app.getPath('home')
}

let favoriteCache: FavoriteCache | null = null
let vocabularyCache: VocabularyCache | null = null
interface RunningWarmup {
  promise: Promise<void>
  controller: AbortController
}
const catalogWarmups = new Map<string, RunningWarmup>()
let libraryIndex: LibraryIndex | null = null
let libraryWatcher: LibraryWatcher | null = null
let indexFlushTimer: ReturnType<typeof setTimeout> | null = null
// Une suppression n'est confirmée qu'après un délai de grâce : un renommage
// externe émet `unlink` puis `add`, et l'ancienne entrée doit rester disponible
// assez longtemps pour que l'ajout la reconnaisse par son empreinte.
const REMOVAL_GRACE_MS = 2000
const removalGrace = createRemovalGrace(REMOVAL_GRACE_MS)
// Écritures de l'app en cours de stabilisation : leurs événements de
// surveillance ne doivent pas provoquer un rechargement visible ni un doublon.
const recentWrites = new Map<string, number>()
const WRITE_ECHO_MS = 2000

function getLibraryIndex(): LibraryIndex {
  libraryIndex ??= new LibraryIndex(join(app.getPath('userData'), 'index.json'))
  return libraryIndex
}

function markWrite(path: string): void {
  const now = Date.now()
  for (const [knownPath, writtenAt] of recentWrites) {
    if (now - writtenAt >= WRITE_ECHO_MS) {
      recentWrites.delete(knownPath)
    }
  }
  recentWrites.set(path, now)
}

function isRecentWrite(path: string): boolean {
  const writtenAt = recentWrites.get(path)
  if (writtenAt === undefined) {
    return false
  }
  if (Date.now() - writtenAt < WRITE_ECHO_MS) {
    return true
  }
  recentWrites.delete(path)
  return false
}

// La surveillance peut produire plusieurs événements rapprochés : l'index est
// un cache, on regroupe ses écritures au lieu de réécrire le JSON à chaque
// fichier.
function scheduleIndexFlush(): void {
  if (indexFlushTimer) {
    return
  }
  indexFlushTimer = setTimeout(() => {
    indexFlushTimer = null
    getLibraryIndex().flush()
  }, 100)
}

function toIndexedFile(image: ScannedImage): IndexedFile {
  return {
    id: image.id,
    path: image.path,
    size: image.size,
    mtimeMs: image.mtimeMs,
    birthtimeMs: image.birthtimeMs
  }
}

// Un scan partiel ne peut pas reconstruire les dimensions des fichiers d'un
// sous-dossier illisible, mais il peut garder leur place dans la galerie.
function preservedImages(folder: string, images: ScannedImage[]): ScannedImage[] {
  const seen = new Set(images.map((image) => image.path))
  const preserved: ScannedImage[] = []
  for (const entry of getLibraryIndex().entries(folder)) {
    if (seen.has(entry.path)) {
      continue
    }
    const id = entry.id ?? stableId(relative(folder, entry.path))
    preserved.push({
      id,
      path: entry.path,
      name: basename(entry.path, extname(entry.path)),
      width: 0,
      height: 0,
      thumbUrl: `thumb://${id}`,
      fullUrl: `image://${id}`,
      addedAt: entry.addedAt,
      size: entry.size,
      mtimeMs: entry.mtimeMs,
      birthtimeMs: entry.addedAt
    })
  }
  return preserved
}

async function scanFolder(folder: string): Promise<ScannedImage[]> {
  const { images, complete } = await scanImagesDetailed(folder)
  const dates = getLibraryIndex().reconcile(folder, images, Date.now(), complete)
  const scanned = images.map((image) =>
    withAddedAt(image, dates.get(image.path) ?? image.addedAt)
  )
  if (complete) {
    return scanned
  }
  return [...scanned, ...preservedImages(folder, scanned)]
}

function getFavoriteCache(): FavoriteCache {
  favoriteCache ??= new FavoriteCache(join(app.getPath('userData'), 'favorites.json'))
  return favoriteCache
}

function getVocabularyCache(): VocabularyCache {
  vocabularyCache ??= new VocabularyCache(join(app.getPath('userData'), 'vocabulary.json'))
  return vocabularyCache
}

// Le cache ne doit jamais faire échouer une écriture de métadonnées : le
// fichier reste la vérité, et un cache perdu se reconstruit en relisant.
function rememberFavorite(folder: string | null, id: string, favorite: boolean): void {
  if (!folder) {
    return
  }
  try {
    getFavoriteCache().remember(folder, id, favorite)
  } catch (error) {
    console.warn(`Cache des favoris non enregistré : ${id}`, error)
  }
}

// Le renommage change l'identifiant : le cache des favoris doit suivre, sinon
// le cœur disparaîtrait au prochain démarrage. Une panne de cache ne doit pas
// annuler le renommage déjà fait sur le disque.
function moveFavorite(folder: string | null, oldId: string, newId: string): void {
  if (!folder || oldId === newId) {
    return
  }
  try {
    getFavoriteCache().rename(folder, oldId, newId)
  } catch (error) {
    console.warn(`Cache des favoris non déplacé : ${oldId} → ${newId}`, error)
  }
}

function rememberVocabulary(
  folder: string | null,
  values: {
    artist?: string
    types?: readonly string[]
    movements?: readonly string[]
    tags?: readonly string[]
  }
): void {
  if (!folder) {
    return
  }
  try {
    getVocabularyCache().remember(folder, values)
  } catch (error) {
    // Le cache d'autocomplétion ne doit jamais faire échouer une lecture ni une
    // écriture de métadonnées.
    console.warn('Vocabulaire non enregistré', error)
  }
}

// Le catalogue est poussé par lots pendant le préchauffage : une seule
// émission par lot, jamais une par fichier, pour ne pas noyer le renderer.
function broadcastCatalog(folder: string, entries: CatalogUpdate['entries']): void {
  if (entries.length === 0) {
    return
  }
  const update: CatalogUpdate = { folder, entries }
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.catalogUpdated, update)
    }
  }
}

function broadcastLibrary(update: LibraryUpdate): void {
  if (
    update.upserted.length === 0 &&
    update.removed.length === 0 &&
    update.moved.length === 0
  ) {
    return
  }
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC.libraryUpdated, update)
    }
  }
}

// Le watcher ne fait qu'un constat de disque : il ignore ses propres échos et
// laisse l'index décider de l'identité et de la date d'ajout.
async function handleWatchedUpsert(
  folder: string,
  path: string,
  kind: 'add' | 'change'
): Promise<void> {
  if (isRecentWrite(path)) {
    return
  }
  let image = await scanFile(folder, path)
  if (!image) {
    // Le fichier a disparu entre l'événement et la lecture : le prochain
    // événement de suppression fera le ménage. Surtout, ne pas annuler la
    // grâce ici : un `change` retardé après un vrai `unlink` réactiverait
    // sinon une œuvre qui n'existe plus.
    return
  }
  // Le fichier existe : un `add` ou un `change` après un `unlink` peut être un
  // déplacement (nouveau chemin) ou une réapparition au même chemin.
  removalGrace.cancel(path)

  let movedFrom: StoredEntry | null = null
  if (!getLibraryIndex().findByPath(folder, path)) {
    const candidate = getLibraryIndex().findByFingerprint(
      folder,
      image.size,
      image.mtimeMs,
      path
    )
    // Une copie laisse l'original en place : seule l'absence de l'ancien chemin
    // autorise à parler d'un déplacement.
    if (candidate?.id && !existsSync(candidate.path)) {
      movedFrom = candidate
      getLibraryIndex().move(folder, candidate.path, path, image.id)
    }
  }

  let metadata: ImageMetadata | undefined
  // Un repli de lecture ne prouve pas que le backfill a réussi : le fichier
  // sera relu au prochain passage plutôt que marqué comme traité.
  let backfilled = false
  try {
    if (kind === 'add') {
      // Un ajout bénéficie du remplissage depuis le nom. Une modification
      // externe, elle, se contente d'être relue : l'app ne réécrit pas une
      // métadonnée que quelqu'un vient volontairement de changer.
      const result = await writeMissingFromFilename(path)
      metadata = result.metadata
      backfilled = true
      if (result.wrote) {
        markWrite(path)
        const refreshed = await scanFile(folder, path)
        if (refreshed) {
          image = refreshed
        }
      }
    } else {
      metadata = await readImageMetadata(path)
    }
  } catch (error) {
    console.warn(`Métadonnées non complétées : ${path}`, error)
    try {
      metadata = await readImageMetadata(path)
    } catch (readError) {
      // Fichier illisible : on garde ce que l'app sait déjà de l'œuvre.
      console.warn(`Métadonnées illisibles : ${path}`, readError)
    }
  }

  const { id, addedAt } = getLibraryIndex().rememberWatched(
    folder,
    toIndexedFile(image),
    metadata,
    Date.now(),
    backfilled
  )
  if (movedFrom?.id && movedFrom.id !== id) {
    unregisterSource(movedFrom.id)
    moveFavorite(folder, movedFrom.id, id)
  }
  registerSource(id, path)
  if (metadata) {
    rememberFavorite(folder, id, metadata.favorite)
    rememberVocabulary(folder, metadata)
    broadcastCatalog(folder, [{ id, metadata }])
  }
  scheduleIndexFlush()

  const entry: ImageEntry = { ...toImageEntry(image), id, addedAt }
  broadcastLibrary({
    folder,
    upserted: [entry],
    removed: [],
    moved: movedFrom?.id ? [{ from: movedFrom.id, to: id }] : []
  })
}

function removeWatchedNow(folder: string, path: string): void {
  removalGrace.cancel(path)
  if (isRecentWrite(path)) {
    return
  }
  const id = getLibraryIndex().removeByPath(folder, path)
  if (!id) {
    return
  }
  unregisterSource(id)
  try {
    // Sans cela, un fichier recréé au même chemin hériterait d'un cœur
    // fantôme au prochain démarrage.
    getFavoriteCache().remember(folder, id, false)
  } catch (error) {
    console.warn(`Favori non retiré du cache : ${id}`, error)
  }
  scheduleIndexFlush()
  broadcastLibrary({ folder, upserted: [], removed: [id], moved: [] })
}

function handleWatchedRemove(folder: string, path: string): void {
  removalGrace.schedule(path, () => {
    removeWatchedNow(folder, path)
  })
}

function stopWatching(): void {
  removalGrace.clear()
  const watcher = libraryWatcher
  libraryWatcher = null
  if (watcher) {
    void watcher.close().catch((error) => {
      console.warn('Arrêt de la surveillance impossible', error)
    })
  }
}

function startWatching(folder: string): void {
  stopWatching()
  libraryWatcher = watchLibrary(folder, {
    upsert: (path, kind) => handleWatchedUpsert(folder, path, kind),
    remove: (path) => handleWatchedRemove(folder, path)
  })
}

// L'index garde les métadonnées lues, avec l'empreinte du fichier au moment de
// la lecture. Une panne de cache ne doit jamais faire échouer une écriture.
async function rememberCatalogEntry(
  folder: string,
  id: string,
  path: string,
  metadata: ImageMetadata,
  backfilled = false
): Promise<void> {
  try {
    const stats = await stat(path)
    const file: IndexedFile = {
      id,
      path,
      size: stats.size,
      mtimeMs: stats.mtimeMs,
      birthtimeMs: stats.birthtimeMs
    }
    if (backfilled) {
      // Le remplissage vient d'être fait (ou constaté) : on le marque pour que
      // le préchauffage ne relise pas ce fichier à chaque lancement. L'empreinte
      // est d'abord alignée sur le stat, sinon la garde anti-périmé du lot
      // rejetterait notre propre écriture.
      getLibraryIndex().refreshFile(folder, file, metadata.favorite)
      getLibraryIndex().rememberMetadataBatch(folder, [
        { file, metadata, backfilled: true }
      ])
    } else {
      getLibraryIndex().rememberMetadata(folder, file, metadata)
    }
    getLibraryIndex().flush()
  } catch (error) {
    console.warn(`Catalogue non mis à jour : ${id}`, error)
  }
}

// Après une bascule de favori, la taille et la date changent : on rafraîchit
// l'empreinte et le booléen sans relire ni remplacer le reste des métadonnées.
async function refreshCatalogFingerprint(
  folder: string,
  id: string,
  path: string,
  favorite: boolean
): Promise<void> {
  try {
    const stats = await stat(path)
    getLibraryIndex().refreshFile(
      folder,
      {
        id,
        path,
        size: stats.size,
        mtimeMs: stats.mtimeMs,
        birthtimeMs: stats.birthtimeMs
      },
      favorite
    )
    getLibraryIndex().flush()
  } catch (error) {
    console.warn(`Empreinte du catalogue non rafraîchie : ${id}`, error)
  }
}

async function backfillAndRemember(id: unknown): Promise<ImageMetadata> {
  const { id: imageId, metadata, writeError } = await backfillMetadataFor(id, {
    isValidId: isValidImageId,
    sourcePath: getSourcePath,
    read: readImageMetadata,
    write: writeMetadata,
    backfill: writeMissingFromFilename
  })
  if (writeError) {
    console.warn(`Remplissage depuis le nom de fichier échoué : ${imageId}`, writeError)
  }
  // Le fichier gagne toujours sur le cache : une étiquette modifiée depuis
  // un autre outil corrige l'entrée au passage.
  const folder = loadSettings().sourceFolder
  rememberFavorite(folder, imageId, metadata.favorite)
  rememberVocabulary(folder, metadata)
  if (folder) {
    const source = getSourcePath(imageId)
    if (source) {
      await rememberCatalogEntry(folder, imageId, source, metadata, !writeError)
    }
    broadcastCatalog(folder, [{ id: imageId, metadata }])
  }
  return metadata
}

function abortCatalogWarmups(): void {
  for (const running of catalogWarmups.values()) {
    running.controller.abort()
  }
  catalogWarmups.clear()
}

function warmCatalogInBackground(folder: string, entries: readonly IndexedFile[]): void {
  const running = catalogWarmups.get(folder)
  if (running && !running.controller.signal.aborted) {
    return
  }
  const controller = new AbortController()
  let task: Promise<void>
  task = warmCatalog(
    folder,
    entries,
    {
      read: readImageMetadata,
      backfill: async (file) => {
        try {
          // Lecture, calcul et écriture atomiques : une édition utilisateur
          // concurrente ne peut pas être écrasée par un état lu plus tôt.
          const { metadata, wrote } = await writeMissingFromFilename(file.path)
          // Une écriture change la taille du fichier : l'index doit garder
          // l'empreinte réelle, sinon le prochain scan jetterait le cache.
          if (!wrote) {
            return { metadata, file, backfilled: true }
          }
          try {
            const stats = await stat(file.path)
            return {
              metadata,
              file: {
                ...file,
                size: stats.size,
                mtimeMs: stats.mtimeMs,
                birthtimeMs: stats.birthtimeMs
              },
              backfilled: true
            }
          } catch (error) {
            // L'écriture a réussi : perdre l'empreinte ne doit pas faire perdre
            // les métadonnées écrites. Le prochain scan corrigera la taille.
            console.warn(`Empreinte non relue après remplissage : ${file.path}`, error)
            return { metadata, file, backfilled: true }
          }
        } catch (error) {
          // L'opération atomique a échoué : on relit une seule fois l'état
          // intact pour indexer le fichier, sans le marquer comme rempli.
          console.warn(`Remplissage depuis le nom de fichier échoué : ${file.path}`, error)
          try {
            const metadata = await readImageMetadata(file.path)
            return { metadata, file, backfilled: false }
          } catch {
            // Même la lecture de repli échoue : le warmup ne peut rien indexer.
            throw error
          }
        }
      },
      index: getLibraryIndex(),
      vocabulary: getVocabularyCache(),
      onProgress: (batch) => broadcastCatalog(folder, batch)
    },
    controller.signal
  )
    .catch((error) => {
      console.warn(`Catalogue non construit : ${folder}`, error)
    })
    .finally(() => {
      if (catalogWarmups.get(folder)?.promise === task) {
        catalogWarmups.delete(folder)
      }
    })
  catalogWarmups.set(folder, { promise: task, controller })
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    backgroundColor: '#faf8f3',
    title: 'Galerie',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.on('ready-to-show', () => win.show())

  win.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error(`Échec du preload ${preloadPath} :`, error)
  })

  // L'application ne montre que des fichiers locaux : aucune fenêtre ni
  // navigation vers l'extérieur ne doit pouvoir s'ouvrir depuis le renderer.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) {
      event.preventDefault()
      console.warn(`Navigation refusée : ${url}`)
    }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.on('second-instance', () => {
  const [win] = BrowserWindow.getAllWindows()
  if (!win) {
    return
  }
  if (win.isMinimized()) {
    win.restore()
  }
  win.focus()
})

app.whenReady().then(() => {
  if (!hasSingleInstanceLock) {
    return
  }

  registerThumbProtocol()
  registerImageProtocol()

  ipcMain.handle(IPC.getSettings, (): Settings => loadSettings())

  ipcMain.handle(IPC.chooseFolder, async (): Promise<ChooseResult> => {
    const settings = loadSettings()
    const result = await dialog.showOpenDialog({
      title: 'Choisir votre dossier d’œuvres',
      defaultPath: settings.sourceFolder ?? defaultSourceFolder(),
      properties: ['openDirectory']
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true, folder: null, images: [] }
    }

    const folder = result.filePaths[0]
    // On ne persiste ni ne bascule qu'une fois le scan réussi : sinon un volume
    // absent laisserait l'application sur un dossier fautif. L'ancien warmup
    // peut donc finir tranquillement tant que le nouveau dossier n'est pas sûr.
    const images = await scanFolder(folder)
    abortCatalogWarmups()
    saveSettings({ sourceFolder: folder })
    setRegistry(images)
    startWatching(folder)
    warmCatalogInBackground(folder, images)
    return { cancelled: false, folder, images: images.map(toImageEntry) }
  })

  ipcMain.handle(IPC.listImages, async (): Promise<ImageEntry[]> => {
    const settings = loadSettings()
    if (!settings.sourceFolder) {
      return []
    }
    const images = await scanFolder(settings.sourceFolder)
    setRegistry(images)
    startWatching(settings.sourceFolder)
    warmCatalogInBackground(settings.sourceFolder, images)
    return images.map(toImageEntry)
  })

  // Le catalogue vient du cache disque : au premier lancement il est vide, puis
  // le préchauffage le remplit par lots. La grille, elle, n'attend jamais.
  ipcMain.handle(IPC.listMetadata, (): ImageCatalog => {
    const folder = loadSettings().sourceFolder
    if (!folder) {
      return {}
    }
    return Object.fromEntries(getLibraryIndex().metadataMap(folder))
  })

  // La lecture complète à l'ouverture du panneau reste utile pour refléter une
  // modification faite hors de l'app. Les champs absents ont déjà été dérivés
  // au préchauffage ; l'opération atomique évite d'écraser une édition
  // concurrente si ce n'est pas encore le cas.
  ipcMain.handle(IPC.readMetadata, (_event, id: unknown): Promise<ImageMetadata> => {
    return backfillAndRemember(id)
  })

  // À l'ouverture d'une œuvre, le nom de fichier peut compléter les champs
  // absents sans attendre l'ouverture du panneau. Lecture et écriture vivent
  // dans la même file : le titre déjà saisi n'est jamais écrasé.
  ipcMain.handle(IPC.backfillMetadata, (_event, id: unknown): Promise<ImageMetadata> => {
    return backfillAndRemember(id)
  })

  ipcMain.handle(
    IPC.writeMetadata,
    async (_event, id: unknown, changes: unknown): Promise<MetadataWriteResult> => {
      const written = await writeMetadataFor(id, changes, {
        isValidId: isValidImageId,
        sourcePath: getSourcePath,
        write: writeMetadata
      })
      const folder = loadSettings().sourceFolder
      const source = getSourcePath(written.id)
      if (!source) {
        throw new Error(`Image inconnue dans le dossier courant : ${written.id}`)
      }
      markWrite(source)

      let result: MetadataWriteResult = {
        id: written.id,
        name: basename(source, extname(source)),
        metadata: written.metadata
      }
      let resultId = written.id
      let resultPath = source

      // Seuls les champs qui composent le nom déclenchent un renommage. Une
      // modification de tags ou de type ne doit pas toucher au fichier.
      if (
        'title' in written.changes ||
        'artist' in written.changes ||
        'year' in written.changes
      ) {
        try {
          const renamed = await renameToMatchMetadata(source, written.metadata)
          if (renamed && folder) {
            const newId = stableId(relative(folder, renamed))
            markWrite(renamed)
            replaceSource(written.id, newId, renamed)
            moveFavorite(folder, written.id, newId)
            getLibraryIndex().move(folder, source, renamed, newId)
            resultId = newId
            resultPath = renamed
            result = {
              id: newId,
              name: basename(renamed, extname(renamed)),
              metadata: written.metadata
            }
          }
        } catch (error) {
          // L'écriture a réussi : on ne la présente pas comme un échec. Le
          // renderer affiche un message distinct pour le renommage.
          console.warn('Renommage dérivé impossible', error)
          result = {
            ...result,
            renameError: error instanceof Error ? error.message : 'Renommage impossible'
          }
        }
      }

      rememberVocabulary(folder, written.changes)
      if (folder) {
        await rememberCatalogEntry(folder, resultId, resultPath, written.metadata)
        broadcastCatalog(folder, [{ id: resultId, metadata: written.metadata }])
      }
      return result
    }
  )

  ipcMain.handle(IPC.getVocabulary, async (): Promise<Vocabulary> => {
    const folder = loadSettings().sourceFolder
    if (!folder) {
      return { artists: [], types: [], movements: [], tags: [] }
    }
    // La première ouverture du panneau peut précéder la fin du préchauffage :
    // on l'attend pour ne pas proposer une autocomplétion vide.
    await catalogWarmups.get(folder)?.promise
    return getVocabularyCache().get(folder)
  })

  ipcMain.handle(IPC.listFavorites, (): string[] => {
    const folder = loadSettings().sourceFolder
    return folder ? getFavoriteCache().ids(folder) : []
  })

  ipcMain.handle(
    IPC.setFavorite,
    async (_event, id: unknown, favorite: unknown): Promise<void> => {
      const written = await setFavoriteFor(id, favorite, {
        isValidId: isValidImageId,
        sourcePath: getSourcePath,
        write: writeFavorite
      })
      const folder = loadSettings().sourceFolder
      rememberFavorite(folder, written.id, written.favorite)
      const source = getSourcePath(written.id)
      if (folder && source) {
        markWrite(source)
        await refreshCatalogFingerprint(folder, written.id, source, written.favorite)
      }
    }
  )

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// exiftool tourne dans un processus persistant : on attend sa fermeture avant
// de quitter, sans boucler sur l'événement relancé par app.quit().
let metadataReaderClosed = false
app.on('before-quit', (event) => {
  if (!hasSingleInstanceLock || metadataReaderClosed) {
    return
  }
  event.preventDefault()
  stopWatching()
  if (indexFlushTimer) {
    clearTimeout(indexFlushTimer)
    indexFlushTimer = null
  }
  closeMetadataReader()
    .catch((error) => {
      console.error('Arrêt du lecteur de métadonnées impossible :', error)
    })
    .finally(() => {
      metadataReaderClosed = true
      // Le dernier lot du préchauffage ne doit pas être perdu : `flush` avale
      // déjà ses propres erreurs, l'index reste un cache.
      libraryIndex?.flush()
      app.quit()
    })
})