import { BrowserWindow } from 'electron'
import { IPC } from '../shared/types'
import type {
  CatalogUpdate,
  LibraryReload,
  LibraryUpdate,
  VaultAvailability
} from '../shared/types'

// Une fenêtre détruite pendant l'émission ferait crasher le processus
// principal : la garde appartient au seul point d'envoi.
function sendToWindows<T>(channel: string, payload: T): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, payload)
    }
  }
}

export function broadcastVaultAvailability(update: VaultAvailability): void {
  sendToWindows(IPC.vaultUnavailable, update)
}

export function broadcastLibraryReload(update: LibraryReload): void {
  sendToWindows(IPC.libraryReloaded, update)
}

// Le catalogue est poussé par lots pendant le préchauffage : une seule
// émission par lot, jamais une par fichier, pour ne pas noyer le renderer.
export function broadcastCatalog(folder: string, entries: CatalogUpdate['entries']): void {
  if (entries.length === 0) {
    return
  }
  sendToWindows<CatalogUpdate>(IPC.catalogUpdated, { folder, entries })
}

export function broadcastLibrary(update: LibraryUpdate): void {
  if (
    update.upserted.length === 0 &&
    update.removed.length === 0 &&
    update.moved.length === 0
  ) {
    return
  }
  sendToWindows(IPC.libraryUpdated, update)
}
