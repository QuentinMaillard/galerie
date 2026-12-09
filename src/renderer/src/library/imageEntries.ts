import type { ImageEntry } from '../../../shared/types'

// Une lecture de dimensions peut échouer sur un fichier momentanément
// verrouillé : elle ne doit pas effacer un ratio déjà connu.
export function keepKnownDimensions(
  next: ImageEntry,
  existing: ImageEntry | undefined
): ImageEntry {
  if (
    existing &&
    existing.width > 0 &&
    existing.height > 0 &&
    (next.width <= 0 || next.height <= 0)
  ) {
    return { ...next, width: existing.width, height: existing.height }
  }
  return next
}
