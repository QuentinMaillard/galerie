import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname } from 'node:path'
import type { Vault } from '../shared/types'

interface StoredVault extends Vault {
  // Dernière ouverture : la liste se lit de la plus récente à la plus ancienne.
  lastOpenedAt: number
}

interface VaultFile {
  vaults: StoredVault[]
  // Chemin du dernier coffre ouvert, conservé même s'il est introuvable au
  // lancement suivant : c'est lui qu'on propose de réessayer.
  lastOpenedPath: string | null
}

function emptyFile(): VaultFile {
  return { vaults: [], lastOpenedPath: null }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStoredVault(value: unknown): value is StoredVault {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.path === 'string' &&
    value.path !== '' &&
    typeof value.name === 'string' &&
    typeof value.lastOpenedAt === 'number' &&
    Number.isFinite(value.lastOpenedAt)
  )
}

function read(file: string): VaultFile {
  let raw: string
  try {
    raw = readFileSync(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return emptyFile()
    }
    console.warn(`Liste des coffres illisible : ${file}`, error)
    return emptyFile()
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isRecord(parsed) || !Array.isArray(parsed.vaults)) {
      console.warn(`Liste des coffres invalide : ${file}`)
      return emptyFile()
    }

    // Le dossier est l'identité d'un coffre : un doublon de chemin est une
    // entrée corrompue, on garde la première.
    const byPath = new Map<string, StoredVault>()
    for (const value of parsed.vaults) {
      if (!isStoredVault(value)) {
        console.warn(`Coffre ignoré (entrée invalide) : ${file}`)
        continue
      }
      if (!byPath.has(value.path)) {
        byPath.set(value.path, {
          path: value.path,
          name: value.name,
          lastOpenedAt: value.lastOpenedAt
        })
      }
    }

    const lastOpenedPath =
      typeof parsed.lastOpenedPath === 'string' &&
      byPath.has(parsed.lastOpenedPath)
        ? parsed.lastOpenedPath
        : null

    return { vaults: [...byPath.values()], lastOpenedPath }
  } catch (error) {
    console.warn(`Liste des coffres corrompue : ${file}`, error)
    return emptyFile()
  }
}

function normalizeName(raw: string, path: string): string {
  return raw.trim() || basename(path) || path
}

function compareVaults(a: StoredVault, b: StoredVault): number {
  if (a.lastOpenedAt !== b.lastOpenedAt) {
    return b.lastOpenedAt - a.lastOpenedAt
  }
  const byName = a.name.localeCompare(b.name)
  return byName !== 0 ? byName : a.path.localeCompare(b.path)
}

// La liste des coffres vit hors du dossier source. Ce n'est pas un cache
// reconstructible comme l'index : elle porte les liens et les étiquettes que
// l'utilisateur a choisis. Une écriture ratée doit donc être signalée.
export class VaultStore {
  private data: VaultFile

  constructor(private readonly file: string) {
    this.data = read(file)
  }

  // Triée par dernière ouverture, la plus récente en haut.
  list(): Vault[] {
    return [...this.data.vaults]
      .sort(compareVaults)
      .map(({ path, name }) => ({ path, name }))
  }

  get(path: string): Vault | undefined {
    const found = this.data.vaults.find((vault) => vault.path === path)
    return found ? { path: found.path, name: found.name } : undefined
  }

  lastOpenedPath(): string | null {
    return this.data.lastOpenedPath
  }

  // Un dossier déjà connu ne crée pas de doublon et ne perd pas son étiquette :
  // l'ouvrir revient simplement à le remonter en tête de liste.
  add(path: string, name: string, now = Date.now()): Vault {
    const existing = this.data.vaults.find((vault) => vault.path === path)
    if (existing) {
      this.touch(path, now)
      return { path: existing.path, name: existing.name }
    }

    const vault: StoredVault = {
      path,
      name: normalizeName(name, path),
      lastOpenedAt: now
    }
    const next: VaultFile = {
      vaults: [...this.data.vaults, vault],
      lastOpenedPath: path
    }
    this.commit(next)
    return { path: vault.path, name: vault.name }
  }

  touch(path: string, now = Date.now()): void {
    const index = this.data.vaults.findIndex((candidate) => candidate.path === path)
    if (index === -1) {
      return
    }
    const vaults = this.data.vaults.map((vault, position) =>
      position === index ? { ...vault, lastOpenedAt: now } : vault
    )
    this.commit({ vaults, lastOpenedPath: path })
  }

  // Renommer ne change que l'étiquette ; le dossier reste l'identité.
  rename(path: string, name: string): Vault | null {
    const vault = this.data.vaults.find((candidate) => candidate.path === path)
    if (!vault) {
      return null
    }
    const nextName = normalizeName(name, path)
    if (vault.name === nextName) {
      return { path: vault.path, name: vault.name }
    }
    const vaults = this.data.vaults.map((candidate) =>
      candidate.path === path ? { ...candidate, name: nextName } : candidate
    )
    this.commit({ ...this.data, vaults })
    return { path: vault.path, name: nextName }
  }

  // Retirer oublie le lien : aucun fichier n'est touché.
  remove(path: string): void {
    if (!this.data.vaults.some((vault) => vault.path === path)) {
      return
    }
    const vaults = this.data.vaults.filter((vault) => vault.path !== path)
    this.commit({
      vaults,
      lastOpenedPath: this.data.lastOpenedPath === path ? null : this.data.lastOpenedPath
    })
  }

  // Le disque et la mémoire ne divergent jamais : l'état courant ne change
  // qu'une fois l'écriture atomique réussie.
  private commit(next: VaultFile): void {
    this.persist(next)
    this.data = next
  }

  private persist(data: VaultFile): void {
    const dir = dirname(this.file)
    mkdirSync(dir, { recursive: true })
    const tmp = `${this.file}.tmp`
    writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
    renameSync(tmp, this.file)
  }
}
