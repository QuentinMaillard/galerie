// Parcourt une série sans boucler : aux extrémités, la navigation s'arrête.
export function moveIndex(current: number, delta: number, count: number): number {
  if (count <= 0) {
    return 0
  }
  const next = current + delta
  if (next < 0) {
    return 0
  }
  if (next > count - 1) {
    return count - 1
  }
  return next
}
