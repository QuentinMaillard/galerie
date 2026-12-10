import { DEFAULT_SLIDE_SECONDS, normalizeSlideSeconds } from '../../../shared/settings'

// Le diaporama est le seul endroit où l'on boucle : la visionneuse manuelle
// s'arrête aux extrémités, lui revient à l'autre bout sans jamais s'arrêter.
export const SLIDE_FADE_MS = 1500

export { DEFAULT_SLIDE_SECONDS }

// La durée vient des réglages ; une valeur absente ou hors des choix admis
// retombe sur le défaut, décidé en un seul endroit.
export function slideDurationMs(seconds?: number | null): number {
  return normalizeSlideSeconds(seconds) * 1000
}

export function wrapSlideIndex(current: number, delta: number, count: number): number {
  if (count <= 0) {
    return 0
  }
  return ((current + delta) % count + count) % count
}
