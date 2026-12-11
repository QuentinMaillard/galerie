import type { Vocabulary } from '../shared/types'
import { readJsonFile, writeJsonAtomic } from './jsonFile'

// Cache d'autocomplétion, rangé par dossier source. Il ne fait jamais autorité :
// il s'alimente des lectures et écritures de métadonnées, et se reconstruit.
interface StoredVocabulary extends Vocabulary {
  warmed: boolean
}

type CacheContent = Record<string, StoredVocabulary>

const EMPTY: StoredVocabulary = {
  artists: [],
  fields: {},
  tags: [],
  warmed: false
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

// Les valeurs d'un champ custom : un dictionnaire slug → liste de valeurs. Une
// entrée invalide est ignorée sans faire perdre le reste du cache.
function fieldLists(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }
  const fields: Record<string, string[]> = {}
  for (const [slug, values] of Object.entries(value)) {
    const list = stringList(values)
    if (slug && list.length > 0) {
      fields[slug] = list
    }
  }
  return fields
}

function parseCache(parsed: unknown): CacheContent | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null
  }
  const content: CacheContent = {}
  for (const [folder, value] of Object.entries(parsed)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      continue
    }
    const stored = value as Record<string, unknown>
    content[folder] = {
      artists: stringList(stored.artists),
      // Les anciens caches rangeaient types et mouvements à part ; ils ne sont
      // plus lus : le schéma du coffre nomme désormais les champs.
      fields: fieldLists(stored.fields),
      tags: stringList(stored.tags),
      warmed: stored.warmed === true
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
      console.warn(`Vocabulaire illisible : ${file}`, result.error)
      return {}
    case 'invalid':
      if (result.error !== undefined) {
        console.warn(`Vocabulaire corrompu : ${file}`, result.error)
      } else {
        console.warn(`Vocabulaire invalide : ${file}`)
      }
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
    const fields: Record<string, string[]> = {}
    for (const [slug, values] of Object.entries(stored.fields)) {
      fields[slug] = [...values]
    }
    return {
      artists: [...stored.artists],
      fields,
      tags: [...stored.tags]
    }
  }

  remember(
    folder: string,
    values: {
      artist?: string
      fields?: Record<string, readonly string[]>
      tags?: readonly string[]
    },
    // Le préchauffage mute en mémoire et regroupe les écritures : il passe
    // `false` puis appelle `flush` aux mêmes bornes que l'index.
    persist = true
  ): void {
    const stored = this.content[folder] ?? {
      ...EMPTY,
      artists: [],
      fields: {},
      tags: []
    }
    let changed = false

    if (values.artist !== undefined) {
      const merged = mergeValues(stored.artists, [values.artist])
      stored.artists = merged.values
      changed ||= merged.changed
    }
    if (values.fields !== undefined) {
      const fields = { ...stored.fields }
      for (const [slug, incoming] of Object.entries(values.fields)) {
        const merged = mergeValues(fields[slug] ?? [], incoming)
        if (merged.changed) {
          fields[slug] = merged.values
          changed = true
        }
      }
      stored.fields = fields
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

  // Remplace le vocabulaire d'un champ après une correction de valeurs : une
  // valeur supprimée ne doit pas rester proposée par l'autocomplétion.
  setFieldValues(folder: string, slug: string, values: readonly string[]): void {
    const stored = this.content[folder] ?? {
      ...EMPTY,
      artists: [],
      fields: {},
      tags: []
    }
    const fields = { ...stored.fields }
    if (values.length > 0) {
      fields[slug] = [...values]
    } else {
      delete fields[slug]
    }
    stored.fields = fields
    this.content[folder] = stored
    this.save()
  }

  warmed(folder: string): boolean {
    return this.content[folder]?.warmed === true
  }

  markWarmed(folder: string): void {
    const stored = this.content[folder] ?? {
      ...EMPTY,
      artists: [],
      fields: {},
      tags: []
    }
    if (stored.warmed) {
      return
    }
    stored.warmed = true
    this.content[folder] = stored
    this.save()
  }

  private save(): void {
    writeJsonAtomic(this.file, this.content)
  }
}
