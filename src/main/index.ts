import { app, BrowserWindow, dialog, ipcMain, protocol, shell } from 'electron'
import { basename, extname, join, relative, sep } from 'node:path'
import { existsSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { VaultStore } from './vaultStore'
import { SettingsStore } from './settingsStore'
import { FieldSchemaStore } from './fieldSchemaStore'
import { rebuildThumbnailCache } from './thumbnails'
import { scanFile, scanImagesDetailed, toImageEntry, withAddedAt } from './scanner'
import type { ScannedImage } from './scanner'
import {
  LibraryIndex,
  indexedFileFromStat,
  type IndexedFile,
  type StoredEntry
} from './libraryIndex'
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
import { renameToMatchMetadata, triggersRename } from './renameImage'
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
import {
  broadcastCatalog,
  broadcastLibrary,
  broadcastLibraryReload,
  broadcastVaultAvailability
} from './broadcast'
import { FavoriteCache } from './favoriteCache'
import { VocabularyCache } from './vocabularyCache'
import { warmCatalog } from './catalogWarmup'
import { registerImageProtocol, registerThumbProtocol } from './protocol'
import { IPC } from '../shared/types'
import {
  BASE_SLUGS,
  MAX_LABEL_LENGTH,
  RESERVED_SLUGS,
  slugify
} from '../shared/fields'
import type { FieldSchema } from '../shared/fields'
import { migrateFieldValues } from './fieldRename'
import {
  countFieldValues,
  fieldValueError,
  removeFieldValue,
  replaceFieldValue
} from '../shared/fieldValues'
import type { FieldValue } from '../shared/fieldValues'
import { normalizeText } from '../shared/text'
import type { VaultSettings, VaultSettingsPatch } from '../shared/settings'
import type {
  Vault,
  VaultSetup,
  ChooseVaultResult,
  OpenVaultResult,
  ImageCatalog,
  ImageEntry,
  ImageMetadata,
  FieldValuesEdit,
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

function defaultVaultFolder(): string {
  const oeuvres = join(app.getAppPath(), 'oeuvres')
  return existsSync(oeuvres) ? oeuvres : app.getPath('home')
}

let favoriteCache: FavoriteCache | null = null
let vocabularyCache: VocabularyCache | null = null
let vaultStore: VaultStore | null = null
let settingsStore: SettingsStore | null = null
let fieldSchemaStore: FieldSchemaStore | null = null
// Le coffre ouvert gouverne toutes les lectures et écritures. Les identifiants
// d'œuvre sont relatifs à la racine : deux coffres peuvent porter le même id,
// d'où la vérification du chemin à chaque demande.
let currentVaultPath: string | null = null
let currentVaultMissing = false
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

function getVaultStore(): VaultStore {
  vaultStore ??= new VaultStore(join(app.getPath('userData'), 'vaults.json'))
  return vaultStore
}

function getSettingsStore(): SettingsStore {
  settingsStore ??= new SettingsStore(join(app.getPath('userData'), 'settings.json'))
  return settingsStore
}

function getFieldSchemaStore(): FieldSchemaStore {
  fieldSchemaStore ??= new FieldSchemaStore()
  return fieldSchemaStore
}

// Une demande d'écriture ou de lecture porte le coffre qu'elle visait. Si
// l'utilisateur a changé de coffre entre-temps, elle est refusée plutôt que
// d'atteindre un fichier homonyme du nouveau coffre.
function requireCurrentVault(path: unknown): string {
  if (typeof path !== 'string' || path !== currentVaultPath) {
    throw new Error('Coffre non ouvert')
  }
  return path
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch (error) {
    // Seul un dossier absent est banal ; une permission refusée ou une panne
    // disque doit être signalée plutôt que présentée comme un coffre manquant.
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn(`Dossier inaccessible : ${path}`, error)
    }
    return false
  }
}

function abortCatalogWarmup(folder: string): void {
  const running = catalogWarmups.get(folder)
  if (running) {
    running.controller.abort()
    catalogWarmups.delete(folder)
  }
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
    birthtimeMs: image.birthtimeMs,
    width: image.width,
    height: image.height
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
    const relativePath = relative(folder, entry.path)
    const id = entry.id ?? stableId(relativePath)
    preserved.push({
      id,
      path: entry.path,
      relativePath: relativePath.split(sep).join('/'),
      name: basename(entry.path, extname(entry.path)),
      width: entry.width ?? 0,
      height: entry.height ?? 0,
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
  const index = getLibraryIndex()
  // Un coffre déjà connu réutilise les dimensions de son index : revenir sur
  // une collection chaude ne redécode pas chaque image avec sharp.
  const cachedDimensions = index.dimensionsLookup(folder)
  const { images, complete } = await scanImagesDetailed(folder, (path, stats) =>
    cachedDimensions(path, stats.size, stats.mtimeMs)
  )
  const dates = index.reconcile(folder, images, Date.now(), complete)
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
    fields?: Record<string, readonly string[]>
    tags?: readonly string[]
  },
  persist = true
): void {
  if (!folder) {
    return
  }
  try {
    getVocabularyCache().remember(folder, values, persist)
  } catch (error) {
    // Le cache d'autocomplétion ne doit jamais faire échouer une lecture ni une
    // écriture de métadonnées.
    console.warn('Vocabulaire non enregistré', error)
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
  // Le schéma du coffre décide quels tags préfixés sont des champs.
  const schema = getFieldSchemaStore().get(folder)
  // Un repli de lecture ne prouve pas que le backfill a réussi : le fichier
  // sera relu au prochain passage plutôt que marqué comme traité.
  let backfilled = false
  try {
    if (kind === 'add') {
      // Un ajout bénéficie du remplissage depuis le nom. Une modification
      // externe, elle, se contente d'être relue : l'app ne réécrit pas une
      // métadonnée que quelqu'un vient volontairement de changer.
      const result = await writeMissingFromFilename(path, schema)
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
      metadata = await readImageMetadata(path, schema)
    }
  } catch (error) {
    console.warn(`Métadonnées non complétées : ${path}`, error)
    try {
      metadata = await readImageMetadata(path, schema)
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
  // Un volume débranché ne doit pas vider la galerie : l'absence est signalée
  // près du nom, et le retour du dossier déclenche un scan complet.
  if (folder === currentVaultPath && currentVaultMissing) {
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
    remove: (path) => handleWatchedRemove(folder, path),
    unavailable: () => {
      if (folder !== currentVaultPath || currentVaultMissing) {
        return
      }
      currentVaultMissing = true
      broadcastVaultAvailability({ path: folder, missing: true })
    },
    available: () => {
      if (folder !== currentVaultPath) {
        return
      }
      void reloadCurrentVault(folder)
    }
  })
}

// Le dossier est revenu : un scan complet remplace la galerie et redémarre la
// surveillance, sans jamais toucher aux fichiers.
async function reloadCurrentVault(folder: string): Promise<void> {
  if (folder !== currentVaultPath) {
    return
  }
  try {
    const images = await scanFolder(folder)
    if (folder !== currentVaultPath) {
      return
    }
    setRegistry(images)
    currentVaultMissing = false
    broadcastVaultAvailability({ path: folder, missing: false })
    broadcastLibraryReload({ folder, images: images.map(toImageEntry) })
    startWatching(folder)
    warmCatalogInBackground(folder, images)
  } catch (error) {
    // Le volume n'est pas encore réellement disponible : on relance la veille
    // pour qu'elle continue de guetter le retour du dossier.
    console.warn(`Coffre toujours indisponible : ${folder}`, error)
    if (folder === currentVaultPath) {
      startWatching(folder)
    }
  }
}

async function openVaultFolder(path: string, name?: string): Promise<OpenVaultResult> {
  const store = getVaultStore()
  const known = store.get(path)

  if (known && !(await isDirectory(path))) {
    // Le coffre n'est pas oublié : il réapparaîtra quand le volume reviendra.
    return { missing: true, vault: known, vaults: store.list(), images: [] }
  }

  // On scanne avant de persister un nouveau coffre : un dossier illisible ne
  // doit pas laisser une entrée fautive dans la liste.
  const images = await scanFolder(path)
  // Le schéma naît avec le coffre : il porte les noms des champs, pas leurs
  // valeurs, et ne bloque jamais l'ouverture de la galerie.
  getFieldSchemaStore().get(path)
  const vault = known ?? store.add(path, name ?? basename(path))
  if (known) {
    store.touch(path)
  }

  // Le préchauffage de l'ancien coffre lirait et écrirait encore ses fichiers
  // après la bascule : il s'arrête avec le changement de coffre.
  if (currentVaultPath && currentVaultPath !== path) {
    abortCatalogWarmup(currentVaultPath)
  }
  currentVaultPath = path
  currentVaultMissing = false
  setRegistry(images)
  startWatching(path)
  warmCatalogInBackground(path, images)
  return {
    missing: false,
    vault,
    vaults: store.list(),
    images: images.map(toImageEntry)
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
    const file = indexedFileFromStat(id, path, stats)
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
      indexedFileFromStat(id, path, stats),
      favorite
    )
    getLibraryIndex().flush()
  } catch (error) {
    console.warn(`Empreinte du catalogue non rafraîchie : ${id}`, error)
  }
}

async function backfillAndRemember(folder: string, id: unknown): Promise<ImageMetadata> {
  const schema = getFieldSchemaStore().get(folder)
  const { id: imageId, source, metadata, writeError } = await backfillMetadataFor(id, {
    isValidId: isValidImageId,
    sourcePath: getSourcePath,
    read: (file) => readImageMetadata(file, schema),
    write: (file, changes) => writeMetadata(file, changes, schema),
    backfill: (file) => writeMissingFromFilename(file, schema)
  })
  if (writeError) {
    console.warn(`Remplissage depuis le nom de fichier échoué : ${imageId}`, writeError)
  }
  // Le fichier gagne toujours sur le cache : une étiquette modifiée depuis
  // un autre outil corrige l'entrée au passage.
  rememberFavorite(folder, imageId, metadata.favorite)
  rememberVocabulary(folder, metadata)
  await rememberCatalogEntry(folder, imageId, source, metadata, !writeError)
  broadcastCatalog(folder, [{ id: imageId, metadata }])
  return metadata
}

// Une correction de vocabulaire doit voir tout le coffre : le préchauffage peut
// encore lire des métadonnées quand la modale s'ouvre.
async function fieldValuesFor(folder: string, slug: string): Promise<FieldValue[]> {
  await catalogWarmups.get(folder)?.promise
  return countFieldValues(
    [...getLibraryIndex().metadataMap(folder).values()].map(
      (metadata) => metadata.fields[slug] ?? []
    )
  )
}

// Un changement de schéma ne modifie pas les fichiers, mais change la façon
// dont leurs mots-clés se répartissent : le catalogue doit être relu avec le
// nouveau schéma, sinon l'interface montrerait l'ancienne lecture jusqu'au
// prochain redémarrage.
async function refreshCatalogWithSchema(folder: string): Promise<void> {
  const schema = getFieldSchemaStore().get(folder)
  let files: ScannedImage[]
  try {
    files = await scanFolder(folder)
  } catch (error) {
    console.warn(`Catalogue non relu après changement de schéma : ${folder}`, error)
    return
  }
  for (const file of files) {
    try {
      const metadata = await readImageMetadata(file.path, schema)
      // Un renommage change les slugs : l'autocomplétion doit suivre sans
      // attendre le prochain préchauffage. L'écriture est groupée à la fin.
      rememberVocabulary(folder, metadata, false)
      await rememberCatalogEntry(folder, file.id, file.path, metadata, true)
      broadcastCatalog(folder, [{ id: file.id, metadata }])
    } catch (error) {
      console.warn(`Métadonnées non relues : ${file.path}`, error)
    }
  }
  try {
    getVocabularyCache().flush()
  } catch (error) {
    console.warn('Vocabulaire non enregistré', error)
  }
}

function warmCatalogInBackground(folder: string, entries: readonly IndexedFile[]): void {
  const running = catalogWarmups.get(folder)
  if (running && !running.controller.signal.aborted) {
    return
  }
  const controller = new AbortController()
  const schema = getFieldSchemaStore().get(folder)
  let task: Promise<void>
  task = warmCatalog(
    folder,
    entries,
    {
      read: (file) => readImageMetadata(file, schema),
      backfill: async (file) => {
        try {
          // Lecture, calcul et écriture atomiques : une édition utilisateur
          // concurrente ne peut pas être écrasée par un état lu plus tôt.
          const { metadata, wrote } = await writeMissingFromFilename(file.path, schema)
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
            const metadata = await readImageMetadata(file.path, schema)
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

  // macOS réserve Cmd+H au masquage de l'application. On intercepte donc la
  // combinaison avant le menu, et on prévient le renderer par IPC : le
  // `preventDefault` empêche à la fois le menu système et le keydown de page.
  win.webContents.on('before-input-event', (event, input) => {
    if (
      input.type === 'keyDown' &&
      (input.meta || input.control) &&
      !input.alt &&
      !input.shift &&
      input.key.toLowerCase() === 'h'
    ) {
      event.preventDefault()
      win.webContents.send(IPC.shortcutHelp)
    }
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

app.whenReady()
  .then(() => {
  if (!hasSingleInstanceLock) {
    return
  }

  registerThumbProtocol()
  registerImageProtocol()

  ipcMain.handle(IPC.getVaults, (): VaultSetup => {
    const store = getVaultStore()
    return { vaults: store.list(), lastVaultPath: store.lastOpenedPath() }
  })

  ipcMain.handle(IPC.getVaultSettings, (_event, vaultPath: unknown): VaultSettings => {
    return getSettingsStore().get(requireCurrentVault(vaultPath))
  })

  ipcMain.handle(
    IPC.setVaultSettings,
    (_event, vaultPath: unknown, patch: unknown): VaultSettings => {
      const folder = requireCurrentVault(vaultPath)
      return getSettingsStore().set(folder, patch as VaultSettingsPatch)
    }
  )

  ipcMain.handle(IPC.rebuildThumbnailCache, (_event, vaultPath: unknown): Promise<void> => {
    requireCurrentVault(vaultPath)
    return rebuildThumbnailCache()
  })

  ipcMain.handle(IPC.chooseVaultFolder, async (): Promise<ChooseVaultResult> => {
    const store = getVaultStore()
    const result = await dialog.showOpenDialog({
      title: 'Ouvrir un dossier comme coffre',
      defaultPath: currentVaultPath ?? store.lastOpenedPath() ?? defaultVaultFolder(),
      properties: ['openDirectory']
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true, path: null, name: '' }
    }

    const path = result.filePaths[0]
    return { cancelled: false, path, name: basename(path) }
  })

  ipcMain.handle(
    IPC.openVault,
    async (_event, path: unknown, name: unknown): Promise<OpenVaultResult> => {
      if (typeof path !== 'string' || path.trim() === '') {
        throw new Error('Dossier invalide')
      }
      if (name !== undefined && typeof name !== 'string') {
        throw new Error('Nom de coffre invalide')
      }
      return openVaultFolder(path, name)
    }
  )

  ipcMain.handle(IPC.renameVault, (_event, path: unknown, name: unknown): Vault[] => {
    if (typeof path !== 'string' || typeof name !== 'string') {
      throw new Error('Coffre invalide')
    }
    getVaultStore().rename(path, name)
    return getVaultStore().list()
  })

  ipcMain.handle(IPC.removeVault, (_event, path: unknown): Vault[] => {
    if (typeof path !== 'string') {
      throw new Error('Coffre invalide')
    }
    getVaultStore().remove(path)
    // Un coffre retiré n'a plus de raison de préchauffer, même s'il n'était
    // pas celui affiché.
    abortCatalogWarmup(path)
    // Retirer le coffre ouvert le referme ; les fichiers et les caches restent
    // en place, seuls le lien et l'affichage disparaissent.
    if (path === currentVaultPath) {
      currentVaultPath = null
      currentVaultMissing = false
      stopWatching()
      setRegistry([])
    }
    return getVaultStore().list()
  })

  ipcMain.handle(IPC.revealVault, async (_event, path: unknown): Promise<string | null> => {
    const folder = requireCurrentVault(path)
    return (await shell.openPath(folder)) || null
  })

  // Révéler une œuvre ne doit jamais écrire ni changer le dossier courant. Si
  // le fichier a disparu, l'appel est sans effet et le dit par `false`.
  ipcMain.handle(
    IPC.revealImage,
    async (_event, vaultPath: unknown, id: unknown): Promise<boolean> => {
      requireCurrentVault(vaultPath)
      if (typeof id !== 'string' || !isValidImageId(id)) {
        throw new Error('Image invalide')
      }
      const source = getSourcePath(id)
      if (!source) {
        return false
      }
      try {
        const stats = await stat(source)
        if (!stats.isFile()) {
          return false
        }
        shell.showItemInFolder(source)
        return true
      } catch {
        return false
      }
    }
  )

  // Le catalogue vient du cache disque : au premier lancement il est vide, puis
  // le préchauffage le remplit par lots. La grille, elle, n'attend jamais.
  ipcMain.handle(IPC.listMetadata, (_event, vaultPath: unknown): ImageCatalog => {
    const folder = requireCurrentVault(vaultPath)
    return Object.fromEntries(getLibraryIndex().metadataMap(folder))
  })

  // Les deux canaux font le même travail : ouvrir le panneau relit l'œuvre, et
  // l'ouvrir dans la visionneuse complète les champs absents sans attendre.
  // Lecture et écriture vivent dans la même file : le titre déjà saisi n'est
  // jamais écrasé.
  const readMetadata = (_event: unknown, vaultPath: unknown, id: unknown) =>
    backfillAndRemember(requireCurrentVault(vaultPath), id)
  ipcMain.handle(IPC.readMetadata, readMetadata)
  ipcMain.handle(IPC.backfillMetadata, readMetadata)

  ipcMain.handle(
    IPC.writeMetadata,
    async (
      _event,
      vaultPath: unknown,
      id: unknown,
      changes: unknown
    ): Promise<MetadataWriteResult> => {
      const folder = requireCurrentVault(vaultPath)
      const schema = getFieldSchemaStore().get(folder)
      const written = await writeMetadataFor(id, changes, {
        isValidId: isValidImageId,
        sourcePath: getSourcePath,
        write: (file, fields) => writeMetadata(file, fields, schema)
      })
      // Le chemin est celui résolu avant l'écriture. Le relire depuis le
      // registre après l'attente pourrait désigner un fichier homonyme du
      // coffre suivant si l'utilisateur a changé de coffre entre-temps.
      const source = written.source
      markWrite(source)

      let result: MetadataWriteResult = {
        id: written.id,
        name: basename(source, extname(source)),
        metadata: written.metadata
      }
      let resultId = written.id
      let resultPath = source

      // Seuls les champs qui composent le nom déclenchent un renommage.
      if (triggersRename(written.changes)) {
        try {
          const renamed = await renameToMatchMetadata(source, written.metadata)
          if (renamed) {
            const newId = stableId(relative(folder, renamed))
            markWrite(renamed)
            // Le registre ne décrit que le coffre ouvert. Si l'utilisateur en
            // a changé pendant l'écriture, `written.id` y désigne une autre
            // œuvre : l'index de l'ancien coffre est mis à jour, pas le
            // registre du nouveau.
            if (folder === currentVaultPath) {
              replaceSource(written.id, newId, renamed)
            }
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
      await rememberCatalogEntry(folder, resultId, resultPath, written.metadata)
      broadcastCatalog(folder, [{ id: resultId, metadata: written.metadata }])
      return result
    }
  )

  ipcMain.handle(
    IPC.getVocabulary,
    async (_event, vaultPath: unknown): Promise<Vocabulary> => {
      const folder = requireCurrentVault(vaultPath)
      // La première ouverture du panneau peut précéder la fin du préchauffage :
      // on l'attend pour ne pas proposer une autocomplétion vide.
      await catalogWarmups.get(folder)?.promise
      return getVocabularyCache().get(folder)
    }
  )

  ipcMain.handle(
    IPC.getFieldSchema,
    (_event, vaultPath: unknown): FieldSchema => {
      const folder = requireCurrentVault(vaultPath)
      return getFieldSchemaStore().get(folder)
    }
  )

  ipcMain.handle(
    IPC.setFieldSchema,
    async (
      _event,
      vaultPath: unknown,
      schema: unknown,
      refreshCatalog: unknown
    ): Promise<FieldSchema> => {
      const folder = requireCurrentVault(vaultPath)
      // La normalisation du store remet les champs de base et écarte les slugs
      // réservés : le renderer ne peut pas casser les invariants du schéma.
      const saved = getFieldSchemaStore().set(folder, schema as FieldSchema)
      // La relecture du catalogue relit chaque image avec exiftool : l'attendre
      // ferait patienter le panneau plusieurs secondes sur un coffre fourni.
      // Elle se poursuit en arrière-plan et diffuse ses mises à jour. Un
      // appelant qui sait le catalogue déjà relu (renommage migré, première
      // ouverture) la saute explicitement.
      if (refreshCatalog !== false) {
        void refreshCatalogWithSchema(folder)
      }
      return saved
    }
  )

  ipcMain.handle(
    IPC.renameField,
    async (
      _event,
      vaultPath: unknown,
      slug: unknown,
      label: unknown
    ): Promise<FieldSchema> => {
      const folder = requireCurrentVault(vaultPath)
      if (typeof slug !== 'string' || typeof label !== 'string') {
        throw new Error('Champ invalide')
      }
      const existing = getFieldSchemaStore().get(folder)
      const field = existing.custom.find((candidate) => candidate.slug === slug)
      if (!field) {
        throw new Error(`Champ inconnu : ${slug}`)
      }

      const trimmed = label.trim()
      if (!trimmed || trimmed.length > MAX_LABEL_LENGTH) {
        throw new Error('Libellé invalide')
      }
      const nextSlug = slugify(trimmed)
      if (!nextSlug || RESERVED_SLUGS.includes(nextSlug)) {
        throw new Error('Ce nom est réservé.')
      }
      // Un renommage interrompu peut avoir laissé les deux préfixes dans le
      // schéma : on le reprend au lieu de refuser.
      const clash = existing.custom.find(
        (candidate) => candidate.slug === nextSlug && candidate.slug !== slug
      )
      const resumed = clash?.label === trimmed
      if (clash && BASE_SLUGS.has(nextSlug)) {
        throw new Error('Ce nom est réservé.')
      }
      if (clash && !resumed) {
        throw new Error('Un champ porte déjà ce nom.')
      }

      // Champ de base ou simple retouche de libellé : aucune valeur à migrer.
      if (BASE_SLUGS.has(field.slug) || nextSlug === field.slug) {
        return getFieldSchemaStore().set(folder, {
          ...existing,
          custom: existing.custom.map((candidate) =>
            candidate.slug === slug ? { ...candidate, label: trimmed } : candidate
          )
        })
      }

      const renamed = { ...field, slug: nextSlug, label: trimmed }
      const intermediate: FieldSchema = {
        ...existing,
        custom: [
          ...existing.custom,
          clash ?? { ...renamed, order: existing.custom.length }
        ]
      }
      // Le schéma intermédiaire rend les deux préfixes lisibles : une panne au
      // milieu de la migration ne transforme pas les valeurs déjà recopiées en
      // tags libres.
      getFieldSchemaStore().set(folder, intermediate)

      try {
        const files = (await scanFolder(folder)).map((file) => file.path)
        await migrateFieldValues({
          files,
          fromSchema: existing,
          writeSchema: intermediate,
          fromSlug: field.slug,
          toSlug: nextSlug,
          read: readImageMetadata,
          write: (file, changes, schema) => writeMetadata(file, changes, schema)
        })
      } catch (error) {
        console.warn(`Migration du champ interrompue : ${slug}`, error)
        throw error
      }

      const saved = getFieldSchemaStore().set(folder, {
        ...existing,
        custom: existing.custom.flatMap((candidate) => {
          if (candidate.slug === slug) {
            return [renamed]
          }
          // Un renommage repris après panne laisse les deux préfixes ; le
          // nouveau prend la place de l'ancien, une seule fois.
          return candidate.slug === nextSlug ? [] : [candidate]
        })
      })
      await refreshCatalogWithSchema(folder)
      return saved
    }
  )

  ipcMain.handle(
    IPC.getFieldValues,
    async (_event, vaultPath: unknown, slug: unknown): Promise<FieldValue[]> => {
      const folder = requireCurrentVault(vaultPath)
      if (typeof slug !== 'string') {
        throw new Error('Champ invalide')
      }
      const field = getFieldSchemaStore()
        .get(folder)
        .custom.find((candidate) => candidate.slug === slug)
      if (!field || field.kind !== 'text') {
        throw new Error(`Champ inconnu : ${slug}`)
      }
      return fieldValuesFor(folder, slug)
    }
  )

  ipcMain.handle(
    IPC.editFieldValue,
    async (
      _event,
      vaultPath: unknown,
      slug: unknown,
      from: unknown,
      to: unknown
    ): Promise<FieldValuesEdit> => {
      const folder = requireCurrentVault(vaultPath)
      if (
        typeof slug !== 'string' ||
        typeof from !== 'string' ||
        (to !== null && typeof to !== 'string')
      ) {
        throw new Error('Valeur invalide')
      }
      if (!normalizeText(from)) {
        throw new Error('Valeur invalide')
      }
      const schema = getFieldSchemaStore().get(folder)
      const field = schema.custom.find((candidate) => candidate.slug === slug)
      if (!field || field.kind !== 'text') {
        throw new Error(`Champ inconnu : ${slug}`)
      }
      const target = normalizeText(from)
      if (to !== null) {
        const invalid = fieldValueError(schema, slug, to)
        if (invalid) {
          throw new Error(invalid)
        }
        // Pas de fusion silencieuse : deux orthographes qui ne diffèrent que par
        // la casse ou les accents restent deux décisions distinctes.
        const clash = (await fieldValuesFor(folder, slug)).some(
          (value) =>
            normalizeText(value.value) === normalizeText(to) &&
            normalizeText(value.value) !== target
        )
        if (clash) {
          throw new Error('Cette valeur existe déjà.')
        }
      }

      let updated = 0
      let failed = 0
      let firstFailure: unknown = null
      for (const [id, metadata] of getLibraryIndex().metadataMap(folder)) {
        // L'utilisateur peut changer de coffre pendant les écritures : le
        // registre ne décrit plus les fichiers de `folder`.
        if (folder !== currentVaultPath) {
          break
        }
        // Filtre bon marché sur l'instantané : seules les œuvres qui portaient
        // la valeur sont relues. Le fichier tranche ensuite, car le catalogue
        // peut avoir vieilli depuis le préchauffage.
        const knownValues = metadata.fields[slug] ?? []
        if (!knownValues.some((value) => normalizeText(value) === target)) {
          continue
        }
        try {
          const path = getSourcePath(id)
          const fresh = await readImageMetadata(path, schema)
          const values = fresh.fields[slug] ?? []
          const next =
            to === null ? removeFieldValue(values, from) : replaceFieldValue(values, from, to)
          if (next === values) {
            continue
          }
          const written = await writeMetadata(path, { fields: { [slug]: [...next] } }, schema)
          markWrite(path)
          await rememberCatalogEntry(folder, id, path, written, true)
          broadcastCatalog(folder, [{ id, metadata: written }])
          updated += 1
        } catch (error) {
          // Une œuvre verrouillée ne doit pas empêcher les autres : on continue
          // et la modale signale les échecs.
          failed += 1
          firstFailure ??= error
          console.warn(`Valeur non mise à jour : ${metadata.title || id}`, error)
        }
      }

      if (updated === 0 && failed > 0) {
        throw firstFailure
      }
      const values = await fieldValuesFor(folder, slug)
      getVocabularyCache().setFieldValues(
        folder,
        slug,
        values.map((value) => value.value)
      )
      return { updated, failed, values }
    }
  )

  ipcMain.handle(IPC.listFavorites, (_event, vaultPath: unknown): string[] => {
    const folder = requireCurrentVault(vaultPath)
    return getFavoriteCache().ids(folder)
  })

  ipcMain.handle(
    IPC.setFavorite,
    async (
      _event,
      vaultPath: unknown,
      id: unknown,
      favorite: unknown
    ): Promise<void> => {
      const folder = requireCurrentVault(vaultPath)
      const written = await setFavoriteFor(id, favorite, {
        isValidId: isValidImageId,
        sourcePath: getSourcePath,
        write: writeFavorite
      })
      rememberFavorite(folder, written.id, written.favorite)
      markWrite(written.source)
      await refreshCatalogFingerprint(folder, written.id, written.source, written.favorite)
    }
  )

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})
.catch((error) => {
  // Sans cette garde, une erreur d'initialisation laissait un processus vivant
  // sans fenêtre et sans explication.
  console.error('Démarrage de l’application impossible :', error)
  app.quit()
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