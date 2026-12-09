import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Vocabulary } from '../shared/types'

// Cache d'autocomplétion, rangé par dossier source. Il ne fait jamais autorité :
// il s'alimente des lectures et écritures de métadonnées, et se reconstruit.
interface StoredVocabulary extends Vocabulary {
  warmed: boolean
}

type CacheContent = Record<string, StoredVocabulary>

const EMPTY: StoredVocabulary = {
  artists: [],
  types: [],
  movements: [],
  tags: [],
  warmed: false
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function readCache(file: string): CacheContent {
  let raw: string
  try {
    raw = readFileSync(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return {}
    }
    console.warn(`Vocabulaire illisible : ${file}`, error)
    return {}
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      console.warn(`Vocabulaire invalide : ${file}`)
      return {}
    }
    const content: CacheContent = {}
    for (const [folder, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        continue
      }
      const stored = value as Record<string, unknown>
      content[folder] = {
        artists: stringList(stored.artists),
        types: stringList(stored.types),
        // Les anciens caches rangeaient le genre ici ; il devient le mouvement.
        movements: stringList(stored.movements ?? stored.genres),
        tags: stringList(stored.tags),
        warmed: stored.warmed === true
      }
    }
    return content
  } catch (error) {
    console.warn(`Vocabulaire corrompu : ${file}`, error)
    return {}
  }
}

// Fusion insensible à la casse : la première orthographe rencontrée gagne, comme
// pour les tags d'une œuvre.
function mergeValues(current: string[], incoming: readonly string[]): {
  values: string[]
  changed: boolean
} {
  const values = [...current]
  const seen = new Set(current.map((value) => value.toLowerCase()))
  let changed = false

  for (const raw of incoming) {
    const value = raw.trim()
    const key = value.toLowerCase()
    if (!value || seen.has(key)) {
      continue
    }
    seen.add(key)
    values.push(value)
    changed = true
  }

  return { values, changed }
}

export class VocabularyCache {
  private content: CacheContent

  constructor(private readonly file: string) {
    this.content = readCache(file)
  }

  get(folder: string): Vocabulary {
    const stored = this.content[folder] ?? EMPTY
    return {
      artists: [...stored.artists],
      types: [...stored.types],
      movements: [...stored.movements],
      tags: [...stored.tags]
    }
  }

  remember(
    folder: string,
    values: {
      artist?: string
      types?: readonly string[]
      movements?: readonly string[]
      tags?: readonly string[]
    },
    // Le préchauffage mute en mémoire et regroupe les écritures : il passe
    // `false` puis appelle `flush` aux mêmes bornes que l'index.
    persist = true
  ): void {
    const stored = this.content[folder] ?? { ...EMPTY }
    let changed = false

    if (values.artist !== undefined) {
      const merged = mergeValues(stored.artists, [values.artist])
      stored.artists = merged.values
      changed ||= merged.changed
    }
    if (values.types !== undefined) {
      const merged = mergeValues(stored.types, values.types)
      stored.types = merged.values
      changed ||= merged.changed
    }
    if (values.movements !== undefined) {
      const merged = mergeValues(stored.movements, values.movements)
      stored.movements = merged.values
      changed ||= merged.changed
    }
    if (values.tags !== undefined) {
      const merged = mergeValues(stored.tags, values.tags)
      stored.tags = merged.values
      changed ||= merged.changed
    }

    if (!changed && this.content[folder]) {
      return
    }
    this.content[folder] = stored
    if (persist) {
      this.save()
    }
  }

  flush(): void {
    this.save()
  }

  warmed(folder: string): boolean {
    return this.content[folder]?.warmed === true
  }

  markWarmed(folder: string): void {
    const stored = this.content[folder] ?? { ...EMPTY }
    if (stored.warmed) {
      return
    }
    stored.warmed = true
    this.content[folder] = stored
    this.save()
  }

  private save(): void {
    const dir = dirname(this.file)
    mkdirSync(dir, { recursive: true })
    const tmp = join(dir, `.${Date.now()}.vocabulary.tmp`)
    writeFileSync(tmp, JSON.stringify(this.content, null, 2), 'utf8')
    renameSync(tmp, this.file)
  }
}
