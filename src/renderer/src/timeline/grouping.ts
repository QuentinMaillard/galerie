import type { ImageEntry } from '../../../shared/types'
import { isValidTimestamp, monthLabel } from '../dateFormat'

export interface TimelineEntry {
  image: ImageEntry
  // Index dans la liste triée transmise à la visionneuse : les flèches du plein
  // écran suivent ainsi l'ordre de la timeline.
  index: number
}

export interface TimelineMonth {
  key: string
  label: string
  entries: TimelineEntry[]
}

export interface Timeline {
  images: ImageEntry[]
  months: TimelineMonth[]
}

const UNKNOWN_KEY = 'unknown'
const UNKNOWN_LABEL = 'Date inconnue'

function validAddedAt(image: ImageEntry): number | null {
  return isValidTimestamp(image.addedAt) ? image.addedAt : null
}

// La date inconnue passe en dernier : elle ne doit pas se mêler aux découvertes
// datées, mais l'œuvre reste visible.
function compareByAddedAt(a: ImageEntry, b: ImageEntry): number {
  const timeA = validAddedAt(a)
  const timeB = validAddedAt(b)
  if (timeA === null) {
    return timeB === null ? 0 : 1
  }
  if (timeB === null) {
    return -1
  }
  return timeB - timeA
}

export function sortByAddedAt(images: readonly ImageEntry[]): ImageEntry[] {
  return [...images].sort(compareByAddedAt)
}

function monthKey(timestampMs: number): string {
  const date = new Date(timestampMs)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function buildTimeline(images: readonly ImageEntry[]): Timeline {
  const ordered = sortByAddedAt(images)
  const months: TimelineMonth[] = []
  let current: TimelineMonth | null = null

  ordered.forEach((image, index) => {
    const time = validAddedAt(image)
    const key = time === null ? UNKNOWN_KEY : monthKey(time)
    if (!current || current.key !== key) {
      current = {
        key,
        label: time === null ? UNKNOWN_LABEL : monthLabel(time),
        entries: []
      }
      months.push(current)
    }
    current.entries.push({ image, index })
  })

  return { images: ordered, months }
}
