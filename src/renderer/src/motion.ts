// Vocabulaire temporel partagé par le CSS et le JavaScript.
// Les valeurs sont dupliquées dans `styles/global.css` : le test de parité
// verrouille l'accord entre les deux sources.

export const DUR_TOUCH_MS = 120
export const DUR_UI_MS = 200
export const DUR_MOVE_MS = 280
export const DUR_SLEEP_MS = 700
export const BEAT_MS = DUR_MOVE_MS * 2

export const EASE_SETTLE = 'cubic-bezier(0.22, 0.61, 0.36, 1)'
export const EASE_LEAVE = 'cubic-bezier(0.55, 0.06, 0.68, 0.19)'
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Lecture à chaque geste : activer ou désactiver le réglage système prend effet
// sans redémarrer l'application.
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  )
}

export function motionDuration(
  durationMs: number,
  reduced = prefersReducedMotion()
): number {
  return reduced ? 0 : durationMs
}
