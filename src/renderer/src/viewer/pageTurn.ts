// Géométrie du feuilletage entre deux œuvres. Fonctions pures : le composant
// garde l'orchestration, les tests fixes le sens et la réduction de mouvement.

export const PAGE_OFFSET_PX = 24

export type PageDirection = 'next' | 'previous'

export interface PageTurnGeometry {
  readonly incomingFromX: number
  readonly outgoingToX: number
}

// La suivante entre par la droite (+24) et pousse l'ancienne vers la gauche ;
// la précédente fait l'inverse.
export function pageTurnGeometry(direction: PageDirection): PageTurnGeometry {
  const sign = direction === 'next' ? 1 : -1
  return {
    incomingFromX: sign * PAGE_OFFSET_PX,
    outgoingToX: -sign * PAGE_OFFSET_PX
  }
}

// Une image zoomée ou une réduction de mouvement demandée interdit le
// feuilletage animé : le changement doit être immédiat.
export function shouldAnimatePageTurn(
  scale: number,
  reducedMotion: boolean
): boolean {
  return scale === 1 && !reducedMotion
}
