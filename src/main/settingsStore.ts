import type { VaultSettings, VaultSettingsPatch } from '../shared/settings'
import {
  DEFAULT_VAULT_SETTINGS,
  mergeVaultSettings,
  normalizeVaultSettings
} from '../shared/settings'
import { readJsonFile, writeJsonAtomic } from './jsonFile'

interface SettingsFile {
  vaults: Record<string, VaultSettings>
}

function emptyFile(): SettingsFile {
  return { vaults: {} }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseSettingsFile(parsed: unknown, file: string): SettingsFile | null {
  if (!isRecord(parsed) || !isRecord(parsed.vaults)) {
    return null
  }

  const vaults: Record<string, VaultSettings> = {}
  for (const [path, value] of Object.entries(parsed.vaults)) {
    if (path === '' || !isRecord(value)) {
      console.warn(`Réglages de coffre ignorés (entrée invalide) : ${file}`)
      continue
    }
    vaults[path] = normalizeVaultSettings(value)
  }
  return { vaults }
}

function read(file: string): SettingsFile {
  const result = readJsonFile(file, (value) => parseSettingsFile(value, file))
  switch (result.status) {
    case 'ok':
      return result.value
    case 'missing':
      return emptyFile()
    case 'unreadable':
      console.warn(`Réglages illisibles : ${file}`, result.error)
      return emptyFile()
    case 'invalid':
      if (result.error !== undefined) {
        console.warn(`Réglages corrompus : ${file}`, result.error)
      } else {
        console.warn(`Réglages invalides : ${file}`)
      }
      return emptyFile()
  }
}

function sameSettings(a: VaultSettings, b: VaultSettings | undefined): boolean {
  return (
    b !== undefined && a.slideshowSeconds === b.slideshowSeconds && a.imageWidth === b.imageWidth
  )
}

// Les réglages vivent hors du dossier source, indexés par le chemin du coffre.
// Un coffre retiré garde les siens : le rouvrir retrouve ses préférences. Ce
// fichier n'est pas critique : une entrée illisible est ignorée sans perdre les
// autres, et un coffre inconnu reçoit les défauts.
export class SettingsStore {
  private data: SettingsFile

  constructor(private readonly file: string) {
    this.data = read(file)
  }

  get(path: string): VaultSettings {
    return { ...(this.data.vaults[path] ?? DEFAULT_VAULT_SETTINGS) }
  }

  // Le disque et la mémoire ne divergent jamais : l'état courant ne change
  // qu'une fois l'écriture atomique réussie.
  set(path: string, patch: VaultSettingsPatch): VaultSettings {
    const next = mergeVaultSettings(this.get(path), patch)
    if (sameSettings(next, this.data.vaults[path])) {
      return next
    }
    const data: SettingsFile = { vaults: { ...this.data.vaults, [path]: next } }
    writeJsonAtomic(this.file, data)
    this.data = data
    return { ...next }
  }
}
