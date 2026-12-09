import type { ImageEntry, ImageMetadata } from '../../../shared/types'
import { matchesFilters, type Filters } from './filters'
import { matchesQuery, tokenizeQuery } from './search'
import { sortImages, type SortKey } from './sort'

export interface LibraryContext {
  metadata: ReadonlyMap<string, ImageMetadata>
  favorites: ReadonlySet<string>
}

export interface Selection {
  query: string
  filters: Filters
  sort: SortKey
  randomRanks: ReadonlyMap<string, number> | null
}

// Réduction sans ordre : sert la timeline, qui garde son ordre chronologique.
export function filterImages(
  images: readonly ImageEntry[],
  context: LibraryContext,
  filters: Filters,
  query: string
): ImageEntry[] {
  const terms = tokenizeQuery(query)
  return images.filter((image) => {
    const metadata = context.metadata.get(image.id)
    return (
      matchesFilters(image, metadata, filters, context.favorites) &&
      matchesQuery(image, metadata, terms)
    )
  })
}

// Intersection recherche + filtres, puis tri. Filtrer d'abord garantit qu'un
// filtre conserve l'ordre relatif du tirage aléatoire.
export function selectImages(
  images: readonly ImageEntry[],
  context: LibraryContext,
  selection: Selection
): ImageEntry[] {
  return sortImages(
    filterImages(images, context, selection.filters, selection.query),
    context.metadata,
    selection.sort,
    selection.randomRanks
  )
}
