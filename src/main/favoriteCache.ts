import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

// Cache des favoris, rangé par dossier source. Ce n'est qu'une commodité de
// démarrage : le fichier reste la source de vérité, et une lecture de
// métadonnées corrige toujours une entrée périmée.
type CacheContent = Record<string, string[]>

function readCache(file: string): CacheContent {
  let raw: string
  try {
    raw = readFileSync(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return {}
    }
    console.warn(`Cache des favoris illisible : ${file}`, error)
    return {}
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      console.warn(`Cache des favoris invalide : ${file}`)
      return {}
    }
    const content: CacheContent = {}
    for (const [folder, ids] of Object.entries(parsed)) {
      if (Array.isArray(ids)) {
        content[folder] = ids.filter((id): id is string => typeof id === 'string')
      }
    }
    return content
  } catch (error) {
    console.warn(`Cache des favoris corrompu : ${file}`, error)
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
    const dir = dirname(this.file)
    mkdirSync(dir, { recursive: true })
    const tmp = join(dir, `.${Date.now()}.favorites.tmp`)
    writeFileSync(tmp, JSON.stringify(this.content, null, 2), 'utf8')
    renameSync(tmp, this.file)
  }
}
