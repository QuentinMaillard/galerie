export interface Settings {
  sourceFolder: string | null
}

export interface ImageEntry {
  id: string
  path: string
  name: string
  width: number
  height: number
  thumbUrl: string
  fullUrl: string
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
}

export const IPC = {
  getSettings: 'settings:get',
  chooseFolder: 'folder:choose',
  listImages: 'images:list'
} as const
