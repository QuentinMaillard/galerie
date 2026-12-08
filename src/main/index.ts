import { app, BrowserWindow, dialog, ipcMain, protocol } from 'electron'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { loadSettings, saveSettings } from './config'
import { scanImages, toImageEntry } from './scanner'
import { setRegistry, getSourcePath, isValidImageId } from './registry'
import { closeMetadataReader, readImageMetadata } from './metadata'
import { readMetadataFor } from './metadataRequest'
import { registerImageProtocol, registerThumbProtocol } from './protocol'
import { IPC } from '../shared/types'
import type { Settings, ChooseResult, ImageEntry, ImageMetadata } from '../shared/types'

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

function defaultSourceFolder(): string {
  const oeuvres = join(app.getAppPath(), 'oeuvres')
  return existsSync(oeuvres) ? oeuvres : app.getPath('home')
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

app.whenReady().then(() => {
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
    const images = await scanImages(folder)
    saveSettings({ sourceFolder: folder })
    setRegistry(images)
    return { cancelled: false, folder, images: images.map(toImageEntry) }
  })

  ipcMain.handle(IPC.listImages, async (): Promise<ImageEntry[]> => {
    const settings = loadSettings()
    if (!settings.sourceFolder) {
      return []
    }
    const images = await scanImages(settings.sourceFolder)
    setRegistry(images)
    return images.map(toImageEntry)
  })

  // Les métadonnées ne sont lues qu'à l'ouverture du panneau : le premier
  // rendu ne paie pas exiftool pour toute la collection.
  ipcMain.handle(IPC.readMetadata, (_event, id: unknown): Promise<ImageMetadata> =>
    readMetadataFor(id, {
      isValidId: isValidImageId,
      sourcePath: getSourcePath,
      read: readImageMetadata
    })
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
  if (metadataReaderClosed) {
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