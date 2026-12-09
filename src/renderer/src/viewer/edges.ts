// Décision de bord pour l'aperçu de navigation : pure, testable sans DOM.
// Une bande de bord est une largeur, pas une zone dessinée : aucun élément ne
// capte le pointeur, le survol se déduit de sa position.

export const EDGE_BAND_PX = 96

export type NavigationEdge = 'previous' | 'next'

export function edgeUnderPointer(
  x: number,
  width: number,
  hasPrevious: boolean,
  hasNext: boolean
): NavigationEdge | null {
  if (!(width > 0) || !Number.isFinite(x)) {
    return null
  }

  // Fenêtre étroite : les deux bandes peuvent se chevaucher. Le bord gauche
  // l'emporte, faute de place pour arbitrer autrement.
  if (hasPrevious && x >= 0 && x < EDGE_BAND_PX) {
    return 'previous'
  }
  if (hasNext && x > width - EDGE_BAND_PX && x <= width) {
    return 'next'
  }
  return null
}
