import { cubicOut } from 'svelte/easing'
import type { TransitionConfig } from 'svelte/transition'
import { DUR_UI_MS, motionDuration } from './motion'

export interface ScreenParams {
  /** Décalage vertical de départ, en pixels. */
  rise?: number
  /** Échelle de départ, entre 0 et 1. */
  scale?: number
  duration?: number
}

const DEFAULT_RISE = 6
const DEFAULT_SCALE = 0.995

// Une seule grammaire pour tous les changements d'écran : accueil, coffre,
// panneaux et modales à venir. L'écran entrant se pose ; le sortant s'efface.
export function screen(
  _node: Element,
  {
    rise = DEFAULT_RISE,
    scale = DEFAULT_SCALE,
    duration = DUR_UI_MS
  }: ScreenParams = {}
): TransitionConfig {
  return {
    duration: motionDuration(duration),
    easing: cubicOut,
    css: (t) => {
      const offset = (1 - t) * rise
      const currentScale = scale + (1 - scale) * t
      return `opacity:${t};transform:translate3d(0, ${offset}px, 0) scale(${currentScale});`
    }
  }
}
