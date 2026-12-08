import { describe, it, expect } from 'vitest'
import { moveIndex } from '../src/renderer/src/viewer/navigation'

describe('moveIndex', () => {
  it('avance et recule dans la série', () => {
    expect(moveIndex(1, 1, 3)).toBe(2)
    expect(moveIndex(1, -1, 3)).toBe(0)
  })

  it('s’arrête aux extrémités au lieu de boucler', () => {
    expect(moveIndex(0, -1, 3)).toBe(0)
    expect(moveIndex(2, 1, 3)).toBe(2)
  })

  it('reste sûr sur une série vide ou d’une seule œuvre', () => {
    expect(moveIndex(0, 1, 0)).toBe(0)
    expect(moveIndex(0, -1, 0)).toBe(0)
    expect(moveIndex(0, 1, 1)).toBe(0)
  })
})
