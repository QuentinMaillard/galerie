import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type {
  CatalogUpdate,
  FieldValuesEdit,
  LibraryReload,
  LibraryUpdate,
  MetadataChanges,
  RendererApi,
  VaultAvailability,
  Vocabulary
} from '../shared/types'
import type { FieldSchema } from '../shared/fields'
import type { FieldValue } from '../shared/fieldValues'
import type { VaultSettingsPatch } from '../shared/settings'

const api: RendererApi = {
  getVaults: () => ipcRenderer.invoke(IPC.getVaults),
  chooseVaultFolder: () => ipcRenderer.invoke(IPC.chooseVaultFolder),
  openVault: (path: string, name?: string) =>
    ipcRenderer.invoke(IPC.openVault, path, name),
  renameVault: (path: string, name: string) =>
    ipcRenderer.invoke(IPC.renameVault, path, name),
  removeVault: (path: string) => ipcRenderer.invoke(IPC.removeVault, path),
  revealVault: (path: string) => ipcRenderer.invoke(IPC.revealVault, path),
  revealImage: (vaultPath: string, id: string) =>
    ipcRenderer.invoke(IPC.revealImage, vaultPath, id),
  listMetadata: (vaultPath: string) => ipcRenderer.invoke(IPC.listMetadata, vaultPath),
  readMetadata: (vaultPath: string, id: string) =>
    ipcRenderer.invoke(IPC.readMetadata, vaultPath, id),
  backfillMetadata: (vaultPath: string, id: string) =>
    ipcRenderer.invoke(IPC.backfillMetadata, vaultPath, id),
  writeMetadata: (vaultPath: string, id: string, changes: MetadataChanges) =>
    ipcRenderer.invoke(IPC.writeMetadata, vaultPath, id, changes),
  getVocabulary: (vaultPath: string): Promise<Vocabulary> =>
    ipcRenderer.invoke(IPC.getVocabulary, vaultPath),
  getFieldSchema: (vaultPath: string): Promise<FieldSchema> =>
    ipcRenderer.invoke(IPC.getFieldSchema, vaultPath),
  setFieldSchema: (
    vaultPath: string,
    schema: FieldSchema,
    refreshCatalog = true
  ): Promise<FieldSchema> =>
    ipcRenderer.invoke(IPC.setFieldSchema, vaultPath, schema, refreshCatalog),
  renameField: (vaultPath: string, slug: string, label: string): Promise<FieldSchema> =>
    ipcRenderer.invoke(IPC.renameField, vaultPath, slug, label),
  getFieldValues: (vaultPath: string, slug: string): Promise<FieldValue[]> =>
    ipcRenderer.invoke(IPC.getFieldValues, vaultPath, slug),
  editFieldValue: (
    vaultPath: string,
    slug: string,
    from: string,
    to: string | null
  ): Promise<FieldValuesEdit> =>
    ipcRenderer.invoke(IPC.editFieldValue, vaultPath, slug, from, to),
  listFavorites: (vaultPath: string) => ipcRenderer.invoke(IPC.listFavorites, vaultPath),
  setFavorite: (vaultPath: string, id: string, favorite: boolean) =>
    ipcRenderer.invoke(IPC.setFavorite, vaultPath, id, favorite),
  getVaultSettings: (vaultPath: string) =>
    ipcRenderer.invoke(IPC.getVaultSettings, vaultPath),
  setVaultSettings: (vaultPath: string, patch: VaultSettingsPatch) =>
    ipcRenderer.invoke(IPC.setVaultSettings, vaultPath, patch),
  rebuildThumbnailCache: (vaultPath: string) =>
    ipcRenderer.invoke(IPC.rebuildThumbnailCache, vaultPath),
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
  },
  onVaultUnavailable: (listener: (update: VaultAvailability) => void) => {
    const handler = (_event: unknown, update: VaultAvailability): void => listener(update)
    ipcRenderer.on(IPC.vaultUnavailable, handler)
    return () => {
      ipcRenderer.removeListener(IPC.vaultUnavailable, handler)
    }
  },
  onLibraryReloaded: (listener: (update: LibraryReload) => void) => {
    const handler = (_event: unknown, update: LibraryReload): void => listener(update)
    ipcRenderer.on(IPC.libraryReloaded, handler)
    return () => {
      ipcRenderer.removeListener(IPC.libraryReloaded, handler)
    }
  },
  onShortcutHelp: (listener: () => void) => {
    const handler = (): void => listener()
    ipcRenderer.on(IPC.shortcutHelp, handler)
    return () => {
      ipcRenderer.removeListener(IPC.shortcutHelp, handler)
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
