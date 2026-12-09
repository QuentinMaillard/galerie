import type { ImageEntry, ImageMetadata } from '../../../shared/types'
import { isValidTimestamp } from '../dateFormat'
import { visibleTitle } from './search'
import { compareText } from './normalize'

export type SortKey = 'addedAt' | 'artist' | 'type' | 'movement' | 'title' | 'random'

function compareNullableText(a: string | null, b: string | null): number {
  if (a === null && b === null) {
    return 0
  }
  if (a === null) {
    return 1
  }
  if (b === null) {
    return -1
  }
  return compareText(a, b)
}

// Une œuvre sans valeur passe en fin de tri, jamais masquée.
function trimmedOrNull(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

// Pour plusieurs valeurs, on trie sur la première dans l'ordre alphabétique.
function firstAlphabetical(values: readonly string[]): string | null {
  return values
    .map((value) => value.trim())
    .filter(Boolean)
    .reduce<string | null>(
      (first, value) => (first === null || compareText(value, first) < 0 ? value : first),
      null
    )
}

function primaryText(
  image: ImageEntry,
  metadata: ImageMetadata | undefined,
  sort: SortKey
): string | null {
  switch (sort) {
    case 'artist':
      return trimmedOrNull(metadata?.artist)
    case 'type':
      return metadata ? firstAlphabetical(metadata.types) : null
    case 'movement':
      return metadata ? firstAlphabetical(metadata.movements) : null
    case 'title':
      return trimmedOrNull(visibleTitle(image, metadata))
    default:
      return null
  }
}

function compareAddedAt(a: ImageEntry, b: ImageEntry): number {
  const timeA = isValidTimestamp(a.addedAt) ? a.addedAt : null
  const timeB = isValidTimestamp(b.addedAt) ? b.addedAt : null
  if (timeA === null) {
    return timeB === null ? 0 : 1
  }
  if (timeB === null) {
    return -1
  }
  return timeB - timeA
}

function compareRank(
  a: ImageEntry,
  b: ImageEntry,
  randomRanks: ReadonlyMap<string, number> | null
): number {
  const rankA = randomRanks?.get(a.id)
  const rankB = randomRanks?.get(b.id)
  if (rankA === undefined) {
    return rankB === undefined ? 0 : 1
  }
  if (rankB === undefined) {
    return -1
  }
  return rankA - rankB
}

// Départage systématique pour un ordre stable et sans clignotement.
function compareTie(
  a: ImageEntry,
  b: ImageEntry,
  metadata: ReadonlyMap<string, ImageMetadata>
): number {
  const byDate = compareAddedAt(a, b)
  if (byDate !== 0) {
    return byDate
  }
  const byTitle = compareNullableText(
    trimmedOrNull(visibleTitle(a, metadata.get(a.id))),
    trimmedOrNull(visibleTitle(b, metadata.get(b.id)))
  )
  if (byTitle !== 0) {
    return byTitle
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

export function sortImages(
  images: readonly ImageEntry[],
  metadata: ReadonlyMap<string, ImageMetadata>,
  sort: SortKey,
  randomRanks: ReadonlyMap<string, number> | null
): ImageEntry[] {
  return [...images].sort((a, b) => {
    let primary: number
    if (sort === 'addedAt') {
      primary = compareAddedAt(a, b)
    } else if (sort === 'random') {
      primary = compareRank(a, b, randomRanks)
    } else {
      primary = compareNullableText(
        primaryText(a, metadata.get(a.id), sort),
        primaryText(b, metadata.get(b.id), sort)
      )
    }
    return primary !== 0 ? primary : compareTie(a, b, metadata)
  })
}
