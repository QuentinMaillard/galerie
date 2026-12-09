import { app, BrowserWindow, dialog, ipcMain, protocol } from 'electron'
import { basename, extname, join, relative } from 'node:path'
import { existsSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { loadSettings, saveSettings } from './config'
import { scanImages, toImageEntry, withAddedAt } from './scanner'
import { LibraryIndex, type IndexedFile } from './libraryIndex'
import { stableId } from './files'
import { setRegistry, getSourcePath, isValidImageId, replaceSource } from './registry'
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

function getLibraryIndex(): LibraryIndex {
  libraryIndex ??= new LibraryIndex(join(app.getPath('userData'), 'index.json'))
  return libraryIndex
}

async function scanFolder(folder: string): Promise<Awaited<ReturnType<typeof scanImages>>> {
  const images = await scanImages(folder)
  const dates = getLibraryIndex().reconcile(folder, images)
  return images.map((image) => withAddedAt(image, dates.get(image.path) ?? image.addedAt))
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