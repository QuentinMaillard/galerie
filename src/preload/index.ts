import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type { MetadataChanges, RendererApi, Vocabulary } from '../shared/types'

const api: RendererApi = {
  getSettings: () => ipcRenderer.invoke(IPC.getSettings),
  chooseFolder: () => ipcRenderer.invoke(IPC.chooseFolder),
  listImages: () => ipcRenderer.invoke(IPC.listImages),
  readMetadata: (id: string) => ipcRenderer.invoke(IPC.readMetadata, id),
  backfillMetadata: (id: string) => ipcRenderer.invoke(IPC.backfillMetadata, id),
  writeMetadata: (id: string, changes: MetadataChanges) =>
    ipcRenderer.invoke(IPC.writeMetadata, id, changes),
  getVocabulary: (): Promise<Vocabulary> => ipcRenderer.invoke(IPC.getVocabulary),
  listFavorites: () => ipcRenderer.invoke(IPC.listFavorites),
  setFavorite: (id: string, favorite: boolean) =>
    ipcRenderer.invoke(IPC.setFavorite, id, favorite)
}

contextBridge.exposeInMainWorld('api', api)
