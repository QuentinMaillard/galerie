import { readJsonFile, writeJsonAtomic } from './jsonFile'

// Cache des favoris, rangé par dossier source. Ce n'est qu'une commodité de
// démarrage : le fichier reste la source de vérité, et une lecture de
// métadonnées corrige toujours une entrée périmée.
type CacheContent = Record<string, string[]>

function parseCache(parsed: unknown): CacheContent | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null
  }
  const content: CacheContent = {}
  for (const [folder, ids] of Object.entries(parsed)) {
    if (Array.isArray(ids)) {
      content[folder] = ids.filter((id): id is string => typeof id === 'string')
    }
  }
  return content
}

function readCache(file: string): CacheContent {
  const result = readJsonFile(file, parseCache)
  switch (result.status) {
    case 'ok':
      return result.value
    case 'missing':
      return {}
    case 'unreadable':
      console.warn(`Cache des favoris illisible : ${file}`, result.error)
      return {}
    case 'invalid':
      if (result.error !== undefined) {
        console.warn(`Cache des favoris corrompu : ${file}`, result.error)
      } else {
        console.warn(`Cache des favoris invalide : ${file}`)
      }
      return {}
  }
}

export class FavoriteCache {
  private content: CacheContent

  constructor(private readonly file: string) {
    this.content = readCache(file)
  }

  ids(folder: string): string[] {
    return [...(this.content[folder] ?? [])]
  }

  remember(folder: string, id: string, favorite: boolean): void {
    const ids = new Set(this.content[folder] ?? [])
    const changed = favorite ? !ids.has(id) : ids.has(id)
    if (!changed) {
      return
    }

    if (favorite) {
      ids.add(id)
    } else {
      ids.delete(id)
    }
    this.content[folder] = [...ids]
    this.save()
  }

  // Un renommage change l'identifiant : le favori doit suivre le fichier, sans
  // quoi le cœur disparaîtrait au prochain démarrage.
  rename(folder: string, oldId: string, newId: string): void {
    if (oldId === newId) {
      return
    }
    const ids = new Set(this.content[folder] ?? [])
    if (!ids.delete(oldId)) {
      return
    }
    ids.add(newId)
    this.content[folder] = [...ids]
    this.save()
  }

  private save(): void {
    writeJsonAtomic(this.file, this.content)
  }
}
