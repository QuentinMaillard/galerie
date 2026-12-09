export interface Settings {
  sourceFolder: string | null
}

export interface ImageMetadata {
  title: string
  artist: string
  types: string[]
  movements: string[]
  year: string
  tags: string[]
  favorite: boolean
  comment: string
}

// Champs éditables depuis le panneau. Tous sont optionnels : une écriture ne
// touche que ceux qui sont présents, les autres métadonnées restent intactes.
export interface MetadataChanges {
  title?: string
  artist?: string
  types?: string[]
  movements?: string[]
  year?: string
  tags?: string[]
  comment?: string
}

// Valeurs déjà présentes dans la collection, proposées en autocomplétion.
// C'est un cache : le fichier reste la source de vérité.
export interface Vocabulary {
  artists: string[]
  types: string[]
  movements: string[]
  tags: string[]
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

// Catalogue des métadonnées de toute la collection, clé = identifiant d'œuvre.
// C'est un cache : le fichier reste la source de vérité.
export type ImageCatalog = Record<string, ImageMetadata>

export interface CatalogUpdate {
  // Le lot appartient à un dossier : le renderer ignore ceux d'un dossier qu'il
  // ne regarde plus, même si les identifiants relatifs se ressemblent.
  folder: string
  entries: Array<{ id: string; metadata: ImageMetadata }>
}

// La surveillance pousse les ajouts et retraits sans attendre un scan complet.
// `moved` permet au renderer de faire suivre la sélection et la visionneuse
// quand un renommage externe change l'identifiant d'une œuvre.
export interface LibraryUpdate {
  folder: string
  upserted: ImageEntry[]
  removed: string[]
  moved: Array<{ from: string; to: string }>
}

// Une écriture peut renommer le fichier pour suivre les métadonnées : l'id,
// dérivé du chemin relatif, change alors et doit être repris par le renderer.
export interface MetadataWriteResult {
  id: string
  name: string
  // État relu après écriture, dans la même tâche sérialisée.
  metadata: ImageMetadata
  // Les métadonnées peuvent être écrites alors que le renommage dérivé échoue
  // (collision, nom trop long…). L'appelant doit distinguer les deux.
  renameError?: string
}

export interface RendererApi {
  getSettings(): Promise<Settings>
  chooseFolder(): Promise<ChooseResult>
  listImages(): Promise<ImageEntry[]>
  listMetadata(): Promise<ImageCatalog>
  readMetadata(id: string): Promise<ImageMetadata>
  backfillMetadata(id: string): Promise<ImageMetadata>
  writeMetadata(id: string, changes: MetadataChanges): Promise<MetadataWriteResult>
  getVocabulary(): Promise<Vocabulary>
  listFavorites(): Promise<string[]>
  setFavorite(id: string, favorite: boolean): Promise<void>
  onCatalogUpdated(listener: (update: CatalogUpdate) => void): () => void
  onLibraryUpdated(listener: (update: LibraryUpdate) => void): () => void
}

export const IPC = {
  getSettings: 'settings:get',
  chooseFolder: 'folder:choose',
  listImages: 'images:list',
  listMetadata: 'metadata:list',
  catalogUpdated: 'catalog:updated',
  libraryUpdated: 'library:updated',
  readMetadata: 'metadata:read',
  backfillMetadata: 'metadata:backfill',
  writeMetadata: 'metadata:write',
  getVocabulary: 'vocabulary:get',
  listFavorites: 'favorites:list',
  setFavorite: 'favorite:set'
} as const
