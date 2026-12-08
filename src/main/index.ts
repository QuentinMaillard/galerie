import { app, BrowserWindow, dialog, ipcMain, protocol } from 'electron'
import { basename, extname, join, relative } from 'node:path'
import { existsSync } from 'node:fs'
import { loadSettings, saveSettings } from './config'
import { scanImages, toImageEntry, withAddedAt } from './scanner'
import { LibraryIndex } from './libraryIndex'
import { stableId } from './files'
import { setRegistry, getSourcePath, isValidImageId, replaceSource } from './registry'
import { renameToMatchMetadata } from './renameImage'
import {
  closeMetadataReader,
  readImageMetadata,
  writeFavorite,
  writeMetadata
} from './metadata'
import { backfillMetadataFor } from './metadataBackfillRequest'
import { writeMetadataFor } from './metadataWriteRequest'
import { setFavoriteFor } from './favoriteRequest'
import { FavoriteCache } from './favoriteCache'
import { VocabularyCache } from './vocabularyCache'
import { warmVocabulary } from './vocabularyWarmup'
import { registerImageProtocol, registerThumbProtocol } from './protocol'
import { IPC } from '../shared/types'
import type {
  Settings,
  ChooseResult,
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
const vocabularyWarmups = new Map<string, Promise<void>>()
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

async function backfillAndRemember(id: unknown): Promise<ImageMetadata> {
  const { id: imageId, metadata, writeError } = await backfillMetadataFor(id, {
    isValidId: isValidImageId,
    sourcePath: getSourcePath,
    read: readImageMetadata,
    write: writeMetadata
  })
  if (writeError) {
    console.warn(`Remplissage depuis le nom de fichier échoué : ${imageId}`, writeError)
  }
  // Le fichier gagne toujours sur le cache : une étiquette modifiée depuis
  // un autre outil corrige l'entrée au passage.
  rememberFavorite(loadSettings().sourceFolder, imageId, metadata.favorite)
  rememberVocabulary(loadSettings().sourceFolder, metadata)
  return metadata
}

function warmVocabularyInBackground(folder: string, entries: readonly { path: string }[]): void {
  if (getVocabularyCache().warmed(folder) || vocabularyWarmups.has(folder)) {
    return
  }
  const task = warmVocabulary(folder, entries, {
    read: readImageMetadata,
    cache: getVocabularyCache()
  })
    .catch((error) => {
      console.warn(`Autocomplétion non construite : ${folder}`, error)
    })
    .finally(() => {
      vocabularyWarmups.delete(folder)
    })
  vocabularyWarmups.set(folder, task)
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
    // On ne persiste le dossier qu'une fois le scan réussi : sinon un volume
    // absent laisserait l'application bloquée sur un dossier fautif.
    const images = await scanFolder(folder)
    saveSettings({ sourceFolder: folder })
    setRegistry(images)
    warmVocabularyInBackground(folder, images)
    return { cancelled: false, folder, images: images.map(toImageEntry) }
  })

  ipcMain.handle(IPC.listImages, async (): Promise<ImageEntry[]> => {
    const settings = loadSettings()
    if (!settings.sourceFolder) {
      return []
    }
    const images = await scanFolder(settings.sourceFolder)
    setRegistry(images)
    warmVocabularyInBackground(settings.sourceFolder, images)
    return images.map(toImageEntry)
  })

  // Les métadonnées ne sont lues qu'à l'ouverture du panneau : le premier
  // rendu ne paie pas exiftool pour toute la collection. La lecture complète
  // les champs absents depuis le nom de fichier, une seule fois.
  ipcMain.handle(IPC.readMetadata, (_event, id: unknown): Promise<ImageMetadata> => {
    return backfillAndRemember(id)
  })

  // À l'ouverture d'une œuvre, le nom de fichier peut compléter les champs
  // absents sans attendre l'ouverture du panneau. Le fichier déjà renseigné
  // n'est jamais réécrit.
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
        name: basename(source, extname(source))
      }

      // Seuls les champs qui composent le nom déclenchent un renommage. Une
      // modification de tags ou de type ne doit pas toucher au fichier.
      if (
        'title' in written.changes ||
        'artist' in written.changes ||
        'year' in written.changes
      ) {
        try {
          const metadata = await readImageMetadata(source)
          const renamed = await renameToMatchMetadata(source, metadata)
          if (renamed && folder) {
            const newId = stableId(relative(folder, renamed))
            replaceSource(written.id, newId, renamed)
            moveFavorite(folder, written.id, newId)
            getLibraryIndex().move(folder, source, renamed)
            result = { id: newId, name: basename(renamed, extname(renamed)) }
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
    await vocabularyWarmups.get(folder)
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
      rememberFavorite(loadSettings().sourceFolder, written.id, written.favorite)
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
      app.quit()
    })
})