// Le diaporama est le seul endroit où l'on boucle : la visionneuse manuelle
// s'arrête aux extrémités, lui revient à l'autre bout sans jamais s'arrêter.
export const SLIDE_FADE_MS = 1500
export const DEFAULT_SLIDE_SECONDS = 3.5
export const SLIDE_DURATION_CHOICES = [5, 10, 20, 30] as const

// Une durée absente ou hors des choix admis retombe sur le défaut : l'écran
// de réglage viendra plus tard, on ne devine pas une valeur arbitraire.
export function slideDurationMs(seconds?: number | null): number {
  if (
    typeof seconds === 'number' &&
    SLIDE_DURATION_CHOICES.includes(seconds as (typeof SLIDE_DURATION_CHOICES)[number])
  ) {
    return seconds * 1000
  }
  return DEFAULT_SLIDE_SECONDS * 1000
}

export function wrapSlideIndex(current: number, delta: number, count: number): number {
  if (count <= 0) {
    return 0
  }
  return ((current + delta) % count + count) % count
}
