import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type { RendererApi } from '../shared/types'

const api: RendererApi = {
  getSettings: () => ipcRenderer.invoke(IPC.getSettings),
  chooseFolder: () => ipcRenderer.invoke(IPC.chooseFolder),
  listImages: () => ipcRenderer.invoke(IPC.listImages),
  readMetadata: (id: string) => ipcRenderer.invoke(IPC.readMetadata, id),
  listFavorites: () => ipcRenderer.invoke(IPC.listFavorites),
  setFavorite: (id: string, favorite: boolean) =>
    ipcRenderer.invoke(IPC.setFavorite, id, favorite)
}

contextBridge.exposeInMainWorld('api', api)
