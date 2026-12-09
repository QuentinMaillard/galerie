import { describe, expect, it } from 'vitest'
import { isSeen, withSeen } from '../src/renderer/src/editing/seen'

describe('vu en vrai', () => {
  it('reconnaît le mot-clé réservé sans tenir compte de la casse', () => {
    expect(isSeen(['mer', 'VU EN VRAI'])).toBe(true)
    expect(isSeen(['mer', 'nuit'])).toBe(false)
  })

  it('ajoute le mot-clé sans toucher aux autres tags', () => {
    expect(withSeen(['mer', 'nuit'], true)).toEqual(['mer', 'nuit', 'Vu en vrai'])
  })

  it('retire toutes les variantes du mot-clé et garde les autres tags', () => {
    expect(withSeen(['mer', 'vu en vrai', 'VU EN VRAI', 'nuit'], false)).toEqual([
      'mer',
      'nuit'
    ])
  })

  it('ne duplique pas un mot-clé déjà présent', () => {
    expect(withSeen(['mer', 'Vu en vrai'], true)).toEqual(['mer', 'Vu en vrai'])
  })
})
