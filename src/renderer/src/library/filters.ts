import type { ImageEntry, ImageMetadata } from '../../../shared/types'
import { normalizeText } from './normalize'

export interface Filters {
  artist: string | null
  types: readonly string[]
  movements: readonly string[]
  tags: readonly string[]
  favoritesOnly: boolean
}

export const EMPTY_FILTERS: Filters = {
  artist: null,
  types: [],
  movements: [],
  tags: [],
  favoritesOnly: false
}

export function hasActiveFilters(filters: Filters): boolean {
  return (
    filters.artist !== null ||
    filters.types.length > 0 ||
    filters.movements.length > 0 ||
    filters.tags.length > 0 ||
    filters.favoritesOnly
  )
}

// OU à l'intérieur d'une catégorie : une seule valeur choisie suffit.
function matchesOneOf(
  values: readonly string[],
  selected: readonly string[]
): boolean {
  if (selected.length === 0) {
    return true
  }
  const wanted = new Set(selected.map(normalizeText))
  return values.some((value) => wanted.has(normalizeText(value)))
}

// ET entre catégories ; chaque catégorie vide ne contraint rien.
export function matchesFilters(
  image: ImageEntry,
  metadata: ImageMetadata | undefined,
  filters: Filters,
  favorites: ReadonlySet<string>
): boolean {
  if (filters.favoritesOnly && !favorites.has(image.id)) {
    return false
  }
  if (
    filters.artist !== null &&
    (!metadata || normalizeText(metadata.artist) !== normalizeText(filters.artist))
  ) {
    return false
  }
  if (!metadata) {
    return (
      filters.types.length === 0 &&
      filters.movements.length === 0 &&
      filters.tags.length === 0
    )
  }
  return (
    matchesOneOf(metadata.types, filters.types) &&
    matchesOneOf(metadata.movements, filters.movements) &&
    matchesOneOf(metadata.tags, filters.tags)
  )
}
