export const MIN_SCALE = 1
export const MAX_SCALE = 4

// Progression proportionnelle au geste : un trackpad émet beaucoup
// d'événements là où une molette en émet un seul.
const WHEEL_SENSITIVITY = 0.0015

// Molette vers le haut pour agrandir, vers le bas pour réduire, jamais au-delà
// des bornes. La remise à l'échelle 1 fait office de réinitialisation.
export function nextScale(scale: number, deltaY: number): number {
  if (deltaY === 0) {
    return scale
  }
  const next = scale * Math.exp(-deltaY * WHEEL_SENSITIVITY)
  if (next < MIN_SCALE) {
    return MIN_SCALE
  }
  if (next > MAX_SCALE) {
    return MAX_SCALE
  }
  return next
}

// Débordement maximal d'une œuvre zoomée par rapport à la fenêtre : on ne
// déplace que ce qui dépasse, jamais la bande de papier qui l'entoure.
export function maxOffset(contentSize: number, viewportSize: number, scale: number): number {
  return Math.max(0, (contentSize * scale - viewportSize) / 2)
}

export function clampTranslation(
  x: number,
  y: number,
  maxX: number,
  maxY: number
): { x: number; y: number } {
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
