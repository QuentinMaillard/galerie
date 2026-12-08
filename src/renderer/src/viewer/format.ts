import { isValidTimestamp, monthLabel } from '../dateFormat'

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
})

export function formatAddedAt(timestampMs: number): string {
  if (!isValidTimestamp(timestampMs)) {
    return '—'
  }
  return dateFormatter.format(timestampMs)
}

// Période large puis date exacte : le repère de la timeline et le jour précis.
export function formatAddedPeriod(timestampMs: number): string | null {
  if (!isValidTimestamp(timestampMs)) {
    return null
  }
  return `${monthLabel(timestampMs)} - ${formatAddedAt(timestampMs)}`
}
