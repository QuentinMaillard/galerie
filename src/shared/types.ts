// Le dossier est l'identité d'un coffre ; le nom n'est qu'une étiquette.
import type { VaultSettings, VaultSettingsPatch } from './settings'
import type { FieldSchema } from './fields'
import type { FieldValue } from './fieldValues'

export interface Vault {
  path: string
  name: string
}

export interface VaultSetup {
  vaults: Vault[]
  // Dernier coffre ouvert, même s'il est introuvable au lancement.
  lastVaultPath: string | null
}

export interface ChooseVaultResult {
  cancelled: boolean
  path: string | null
  // Nom proposé, déjà prérempli dans le formulaire de création.
  name: string
}

export interface OpenVaultResult {
  vault: Vault
  vaults: Vault[]
  images: ImageEntry[]
  // Vrai quand le dossier du coffre a disparu : aucune galerie n'est ouverte.
  missing: boolean
}

export interface VaultAvailability {
  path: string
  missing: boolean
}

export interface LibraryReload {
  folder: string
  images: ImageEntry[]
}

export interface ImageMetadata {
  title: string
  artist: string
  year: string
  favorite: boolean
  comment: string
  // Tags libres seulement : les tags préfixés connus du schéma vivent dans
  // `fields`, sous leur slug.
  tags: string[]
  // Valeurs brutes par slug de champ custom. Un booléen vrai vaut ['true'],
  // un booléen faux est absent.
  fields: Record<string, string[]>
}

// Champs éditables depuis le panneau. Tous sont optionnels : une écriture ne
// touche que ceux qui sont présents, les autres métadonnées restent intactes.
export interface MetadataChanges {
  title?: string
  artist?: string
  year?: string
  tags?: string[]
  comment?: string
  // Remplace les valeurs des slugs nommés ; les autres champs restent intacts.
  fields?: Record<string, string[]>
}

// Valeurs déjà présentes dans la collection, proposées en autocomplétion.
// C'est un cache : le fichier reste la source de vérité.
export interface Vocabulary {
  artists: string[]
  // Valeurs par slug de champ custom.
  fields: Record<string, string[]>
  tags: string[]
}

export interface ImageEntry {
  id: string
  name: string
  // Chemin du fichier relatif au coffre, séparateurs « / ». Le renderer en
  // déduit le lieu de l'œuvre sans recevoir le chemin absolu.
  relativePath: string
  width: number
  height: number
  thumbUrl: string
  fullUrl: string
  addedAt: number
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

// Résultat d'une correction du vocabulaire d'un champ : le nombre d'œuvres
// réécrites et la liste à jour, pour rafraîchir la modale sans relire le coffre.
export interface FieldValuesEdit {
  updated: number
  // Écritures refusées par le système (fichier verrouillé, disque plein…) :
  // les autres œuvres ont bien été modifiées.
  failed: number
  values: FieldValue[]
}

export interface RendererApi {
  getVaults(): Promise<VaultSetup>
  chooseVaultFolder(): Promise<ChooseVaultResult>
  openVault(path: string, name?: string): Promise<OpenVaultResult>
  renameVault(path: string, name: string): Promise<Vault[]>
  removeVault(path: string): Promise<Vault[]>
  // Résout avec le message d'erreur du système, ou null si le dossier s'est
  // ouvert. Le renderer ne peut pas ouvrir le Finder lui-même.
  revealVault(path: string): Promise<string | null>
  // Révèle le fichier dans le Finder. Faux si le dossier a disparu : l'action
  // reste alors silencieusement inerte.
  revealImage(vaultPath: string, id: string): Promise<boolean>
  listMetadata(vaultPath: string): Promise<ImageCatalog>
  readMetadata(vaultPath: string, id: string): Promise<ImageMetadata>
  backfillMetadata(vaultPath: string, id: string): Promise<ImageMetadata>
  writeMetadata(
    vaultPath: string,
    id: string,
    changes: MetadataChanges
  ): Promise<MetadataWriteResult>
  getVocabulary(vaultPath: string): Promise<Vocabulary>
  // Schéma des champs du coffre : source des noms, types et visibilités.
  getFieldSchema(vaultPath: string): Promise<FieldSchema>
  // Enregistre un schéma complet (masquage, ajout, suppression, libellés) :
  // aucune valeur d'image n'est touchée. `refreshCatalog` à faux évite une
  // relecture coûteuse quand le catalogue est déjà à jour (première ouverture,
  // renommage déjà migré).
  setFieldSchema(
    vaultPath: string,
    schema: FieldSchema,
    refreshCatalog?: boolean
  ): Promise<FieldSchema>
  // Renomme un champ. Pour un champ custom, le préfixe des fichiers migre après
  // confirmation ; pour un champ conventionné, seul le libellé change.
  renameField(vaultPath: string, slug: string, label: string): Promise<FieldSchema>
  // Valeurs distinctes d'un champ custom texte, avec le nombre d'œuvres.
  getFieldValues(vaultPath: string, slug: string): Promise<FieldValue[]>
  // Renomme une valeur partout ; `to` à null la supprime. Écrit les fichiers.
  editFieldValue(
    vaultPath: string,
    slug: string,
    from: string,
    to: string | null
  ): Promise<FieldValuesEdit>
  listFavorites(vaultPath: string): Promise<string[]>
  setFavorite(vaultPath: string, id: string, favorite: boolean): Promise<void>
  getVaultSettings(vaultPath: string): Promise<VaultSettings>
  setVaultSettings(vaultPath: string, patch: VaultSettingsPatch): Promise<VaultSettings>
  // Vide le cache dérivé des vignettes et le recrée : aucun fichier source
  // n'est touché. Le coffre doit être celui qui est ouvert ; le cache, lui,
  // est commun à tous les coffres.
  rebuildThumbnailCache(vaultPath: string): Promise<void>
  onCatalogUpdated(listener: (update: CatalogUpdate) => void): () => void
  onLibraryUpdated(listener: (update: LibraryUpdate) => void): () => void
  onVaultUnavailable(listener: (update: VaultAvailability) => void): () => void
  onLibraryReloaded(listener: (update: LibraryReload) => void): () => void
  onShortcutHelp(listener: () => void): () => void
}

export const IPC = {
  getVaults: 'vaults:get',
  chooseVaultFolder: 'vault:choose',
  openVault: 'vault:open',
  renameVault: 'vault:rename',
  removeVault: 'vault:remove',
  revealVault: 'vault:reveal',
  revealImage: 'image:reveal',
  listMetadata: 'metadata:list',
  catalogUpdated: 'catalog:updated',
  libraryUpdated: 'library:updated',
  libraryReloaded: 'library:reloaded',
  shortcutHelp: 'shortcut:help',
  vaultUnavailable: 'vault:unavailable',
  readMetadata: 'metadata:read',
  backfillMetadata: 'metadata:backfill',
  writeMetadata: 'metadata:write',
  getVocabulary: 'vocabulary:get',
  getFieldSchema: 'fields:schema',
  setFieldSchema: 'fields:set',
  renameField: 'fields:rename',
  getFieldValues: 'fields:values',
  editFieldValue: 'fields:value-edit',
  listFavorites: 'favorites:list',
  setFavorite: 'favorite:set',
  getVaultSettings: 'settings:get',
  setVaultSettings: 'settings:set',
  rebuildThumbnailCache: 'thumbnails:rebuild'
} as const
