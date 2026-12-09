import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type {
  CatalogUpdate,
  LibraryUpdate,
  MetadataChanges,
  RendererApi,
  Vocabulary
} from '../shared/types'

const api: RendererApi = {
  getSettings: () => ipcRenderer.invoke(IPC.getSettings),
  chooseFolder: () => ipcRenderer.invoke(IPC.chooseFolder),
  listImages: () => ipcRenderer.invoke(IPC.listImages),
  listMetadata: () => ipcRenderer.invoke(IPC.listMetadata),
  readMetadata: (id: string) => ipcRenderer.invoke(IPC.readMetadata, id),
  backfillMetadata: (id: string) => ipcRenderer.invoke(IPC.backfillMetadata, id),
  writeMetadata: (id: string, changes: MetadataChanges) =>
    ipcRenderer.invoke(IPC.writeMetadata, id, changes),
  getVocabulary: (): Promise<Vocabulary> => ipcRenderer.invoke(IPC.getVocabulary),
  listFavorites: () => ipcRenderer.invoke(IPC.listFavorites),
  setFavorite: (id: string, favorite: boolean) =>
    ipcRenderer.invoke(IPC.setFavorite, id, favorite),
  onCatalogUpdated: (listener: (update: CatalogUpdate) => void) => {
    const handler = (_event: unknown, update: CatalogUpdate): void => listener(update)
    ipcRenderer.on(IPC.catalogUpdated, handler)
    return () => {
      ipcRenderer.removeListener(IPC.catalogUpdated, handler)
    }
  },
  onLibraryUpdated: (listener: (update: LibraryUpdate) => void) => {
    const handler = (_event: unknown, update: LibraryUpdate): void => listener(update)
    ipcRenderer.on(IPC.libraryUpdated, handler)
    return () => {
      ipcRenderer.removeListener(IPC.libraryUpdated, handler)
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
