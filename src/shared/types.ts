export interface Settings {
  sourceFolder: string | null
}

export interface ImageMetadata {
  title: string
  artist: string
  genre: string
  tags: string[]
  favorite: boolean
}

export interface ImageEntry {
  id: string
  name: string
  width: number
  height: number
  thumbUrl: string
  fullUrl: string
  addedAt: number
}

export interface ChooseResult {
  cancelled: boolean
  folder: string | null
  images: ImageEntry[]
}

export interface RendererApi {
  getSettings(): Promise<Settings>
  chooseFolder(): Promise<ChooseResult>
  listImages(): Promise<ImageEntry[]>
  readMetadata(id: string): Promise<ImageMetadata>
  listFavorites(): Promise<string[]>
  setFavorite(id: string, favorite: boolean): Promise<void>
}

export const IPC = {
  getSettings: 'settings:get',
  chooseFolder: 'folder:choose',
  listImages: 'images:list',
  readMetadata: 'metadata:read',
  listFavorites: 'favorites:list',
  setFavorite: 'favorite:set'
} as const
