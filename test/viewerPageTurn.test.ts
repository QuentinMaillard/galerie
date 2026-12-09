import { describe, expect, it } from 'vitest'
import {
  PAGE_OFFSET_PX,
  pageTurnGeometry,
  shouldAnimatePageTurn
} from '../src/renderer/src/viewer/pageTurn'

describe('pageTurnGeometry', () => {
  it('fixe le décalage à 24 px', () => {
    expect(PAGE_OFFSET_PX).toBe(24)
  })

  it('fait entrer la suivante par la droite et sortir l’ancienne par la gauche', () => {
    expect(pageTurnGeometry('next')).toEqual({
      incomingFromX: PAGE_OFFSET_PX,
      outgoingToX: -PAGE_OFFSET_PX
    })
  })

  it('fait entrer la précédente par la gauche et sortir l’ancienne par la droite', () => {
    expect(pageTurnGeometry('previous')).toEqual({
      incomingFromX: -PAGE_OFFSET_PX,
      outgoingToX: PAGE_OFFSET_PX
    })
  })
})

describe('shouldAnimatePageTurn', () => {
  it('anime à l’échelle 1 sans réduction de mouvement', () => {
    expect(shouldAnimatePageTurn(1, false)).toBe(true)
  })

  it('coupe l’animation en zoom', () => {
    expect(shouldAnimatePageTurn(1.2, false)).toBe(false)
  })

  it('coupe l’animation quand la réduction est demandée', () => {
    expect(shouldAnimatePageTurn(1, true)).toBe(false)
  })
})
