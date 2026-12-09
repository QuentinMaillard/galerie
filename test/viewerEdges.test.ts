import { describe, expect, it } from 'vitest'
import { EDGE_BAND_PX, edgeUnderPointer } from '../src/renderer/src/viewer/edges'

const WIDTH = 1000

describe('edgeUnderPointer', () => {
  it('reconnaît la bande gauche', () => {
    expect(edgeUnderPointer(0, WIDTH, true, true)).toBe('previous')
    expect(edgeUnderPointer(EDGE_BAND_PX - 1, WIDTH, true, true)).toBe('previous')
  })

  it('reconnaît la bande droite', () => {
    expect(edgeUnderPointer(WIDTH, WIDTH, true, true)).toBe('next')
    expect(edgeUnderPointer(WIDTH - EDGE_BAND_PX + 1, WIDTH, true, true)).toBe(
      'next'
    )
  })

  it('ignore le centre et les bornes intérieures', () => {
    expect(edgeUnderPointer(WIDTH / 2, WIDTH, true, true)).toBeNull()
    expect(edgeUnderPointer(EDGE_BAND_PX, WIDTH, true, true)).toBeNull()
    expect(
      edgeUnderPointer(WIDTH - EDGE_BAND_PX, WIDTH, true, true)
    ).toBeNull()
  })

  it('respecte la disponibilité des voisines', () => {
    expect(edgeUnderPointer(10, WIDTH, false, true)).toBeNull()
    expect(edgeUnderPointer(WIDTH - 10, WIDTH, true, false)).toBeNull()
    expect(edgeUnderPointer(WIDTH - 10, WIDTH, false, true)).toBe('next')
  })

  it('ignore une largeur nulle ou une position invalide', () => {
    expect(edgeUnderPointer(0, 0, true, true)).toBeNull()
    expect(edgeUnderPointer(Number.NaN, WIDTH, true, true)).toBeNull()
    expect(edgeUnderPointer(-1, WIDTH, true, true)).toBeNull()
  })

  it('choisit le bord gauche quand les bandes se chevauchent', () => {
    expect(edgeUnderPointer(50, 100, true, true)).toBe('previous')
  })
})
