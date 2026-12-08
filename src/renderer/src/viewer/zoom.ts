export const MIN_SCALE = 1
export const MAX_SCALE = 4

const WHEEL_FACTOR = 1.1

// Molette vers le haut pour agrandir, vers le bas pour réduire, jamais au-delà
// des bornes. La remise à l'échelle 1 fait office de réinitialisation.
export function nextScale(scale: number, deltaY: number): number {
  const factor = deltaY < 0 ? WHEEL_FACTOR : 1 / WHEEL_FACTOR
  const next = scale * factor
  if (next < MIN_SCALE) {
    return MIN_SCALE
  }
  if (next > MAX_SCALE) {
    return MAX_SCALE
  }
  return next
}

// Une œuvre zoomée ne peut pas être glissée au-delà de son propre débordement :
// on ne la perd jamais hors de la fenêtre.
export function clampTranslation(
  x: number,
  y: number,
  scale: number,
  width: number,
  height: number
): { x: number; y: number } {
  const maxX = Math.max(0, (width * (scale - 1)) / 2)
  const maxY = Math.max(0, (height * (scale - 1)) / 2)
  return {
    x: withoutNegativeZero(Math.min(maxX, Math.max(-maxX, x))),
    y: withoutNegativeZero(Math.min(maxY, Math.max(-maxY, y)))
  }
}

// Math.max(-0, -x) renvoie -0 : on normalise pour que l'immobilité soit un
// zéro ordinaire, pas une curiosité signée.
function withoutNegativeZero(value: number): number {
  return value === 0 ? 0 : value
}
