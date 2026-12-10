// Calcul de la grille : `column-width` seul est une préférence que le
// navigateur étire pour remplir la fenêtre, ce qui rend un curseur de taille
// muet entre deux paliers. On fixe donc le nombre de colonnes, puis la largeur
// exacte de la grille.

export const GRID_GAP = 28

export interface GridLayout {
  columns: number
  width: number
}

export function gridLayout(
  available: number,
  imageWidth: number,
  gap = GRID_GAP
): GridLayout {
  if (
    !Number.isFinite(available) ||
    available <= 0 ||
    !Number.isFinite(imageWidth) ||
    imageWidth <= 0 ||
    !Number.isFinite(gap) ||
    gap < 0
  ) {
    return { columns: 1, width: 0 }
  }

  const columns = Math.max(1, Math.floor((available + gap) / (imageWidth + gap)))
  return {
    columns,
    width: Math.min(available, columns * imageWidth + (columns - 1) * gap)
  }
}
