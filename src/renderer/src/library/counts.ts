import type { ImageEntry, ImageMetadata } from '../../../shared/types'
import { compareText, normalizeText } from './normalize'

export interface OptionCount {
  value: string
  count: number
  // Libellé affiché quand il diffère de la valeur (arbre des dossiers).
  label?: string
  // Profondeur d'indentation pour une liste hiérarchique ; absente ailleurs.
  depth?: number
}

export interface VocabularyCounts {
  artists: OptionCount[]
  types: OptionCount[]
  movements: OptionCount[]
  tags: OptionCount[]
}

interface Bucket {
  // Première orthographe rencontrée : elle sert de libellé au menu.
  value: string
  count: number
}

function addValue(buckets: Map<string, Bucket>, raw: string): void {
  const value = raw.trim()
  const key = normalizeText(value)
  if (!key) {
    return
  }
  const existing = buckets.get(key)
  if (existing) {
    existing.count += 1
  } else {
    buckets.set(key, { value, count: 1 })
  }
}

// Une œuvre qui porte deux fois le même tag ne compte qu'une fois.
function addUniqueValues(buckets: Map<string, Bucket>, values: readonly string[]): void {
  const seen = new Set<string>()
  values.forEach((raw) => {
    const key = normalizeText(raw.trim())
    if (!key || seen.has(key)) {
      return
    }
    seen.add(key)
    addValue(buckets, raw)
  })
}

function toOptions(buckets: Map<string, Bucket>): OptionCount[] {
  return [...buckets.values()]
    .map(({ value, count }) => ({ value, count }))
    .sort((a, b) => compareText(a.value, b.value))
}

// Compteurs sur la collection entière, indépendamment de la recherche et des
// filtres : le menu est la carte de la collection, pas un reflet de la vue.
export function countVocabulary(
  images: readonly ImageEntry[],
  metadata: ReadonlyMap<string, ImageMetadata>
): VocabularyCounts {
  const artists = new Map<string, Bucket>()
  const types = new Map<string, Bucket>()
  const movements = new Map<string, Bucket>()
  const tags = new Map<string, Bucket>()

  images.forEach((image) => {
    const entry = metadata.get(image.id)
    if (!entry) {
      return
    }
    addValue(artists, entry.artist)
    addUniqueValues(types, entry.fields['type'] ?? [])
    addUniqueValues(movements, entry.fields['mouvement'] ?? [])
    addUniqueValues(tags, entry.tags)
  })

  return {
    artists: toOptions(artists),
    types: toOptions(types),
    movements: toOptions(movements),
    tags: toOptions(tags)
  }
}
