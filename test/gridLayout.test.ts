import { describe, expect, it } from 'vitest'
import { GRID_GAP, gridLayout } from '../src/renderer/src/library/gridLayout'

describe('gridLayout', () => {
  it('place autant de colonnes que la largeur utile le permet', () => {
    expect(gridLayout(1216, 300, 28)).toEqual({ columns: 3, width: 956 })
    expect(gridLayout(1300, 300, 28)).toEqual({ columns: 4, width: 1284 })
  })

  it('reste sur une colonne quand une seule œuvre tient', () => {
    expect(gridLayout(800, 960, 28)).toEqual({ columns: 1, width: 800 })
    expect(gridLayout(500, 300, 28)).toEqual({ columns: 1, width: 300 })
  })

  it('plafonne la largeur à l’espace disponible', () => {
    expect(gridLayout(320, 300, GRID_GAP)).toEqual({ columns: 1, width: 300 })
    expect(gridLayout(280, 300, GRID_GAP)).toEqual({ columns: 1, width: 280 })
  })

  it('ne calcule rien sur une mesure absente', () => {
    expect(gridLayout(0, 300)).toEqual({ columns: 1, width: 0 })
    expect(gridLayout(1216, 0)).toEqual({ columns: 1, width: 0 })
    expect(gridLayout(Number.NaN, 300)).toEqual({ columns: 1, width: 0 })
  })
})
