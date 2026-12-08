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

export function monthLabel(timestampMs: number): string {
  const date = new Date(timestampMs)
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
}
