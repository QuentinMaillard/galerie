const MONTH_NAMES = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre'
] as const

// Une date valide est finie, positive et représentable par `Date`. Au-delà,
// `Intl` lèverait et les libellés afficheraient « undefined NaN ».
export function isValidTimestamp(timestampMs: number): boolean {
  return (
    Number.isFinite(timestampMs) &&
    timestampMs > 0 &&
    !Number.isNaN(new Date(timestampMs).getTime())
  )
}

// Tri décroissant partagé par la galerie et la timeline : une date invalide
// passe toujours en dernier sans être masquée.
export function compareTimestampsDesc(a: number, b: number): number {
  const timeA = isValidTimestamp(a) ? a : null
  const timeB = isValidTimestamp(b) ? b : null
  if (timeA === null) {
    return timeB === null ? 0 : 1
  }
  if (timeB === null) {
    return -1
  }
  return timeB - timeA
}

export function monthLabel(timestampMs: number): string {
  const date = new Date(timestampMs)
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
}
