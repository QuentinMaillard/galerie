// L'œuvre regardée garde sa place logique quand la série change sous la
// visionneuse (suppression ou déplacement externe) ; si elle a disparu, l'index
// est ramené dans les bornes au lieu de pointer dans le vide.
export interface CurrentIndex {
  index: number
  id: string
}

export function resolveCurrentIndex(
  ids: readonly string[],
  currentId: string | undefined,
  current: number
): CurrentIndex | null {
  if (!currentId || ids.length === 0) {
    return null
  }
  const found = ids.indexOf(currentId)
  if (found !== -1) {
    return { index: found, id: currentId }
  }
  const index = Math.min(current, ids.length - 1)
  return { index, id: ids[index] }
}
