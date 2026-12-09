import { describe, it, expect } from 'vitest'
import { compareText, normalizeText } from '../src/renderer/src/library/normalize'

describe('normalizeText', () => {
  it('passe en minuscules et supprime les espaces de bord', () => {
    expect(normalizeText('  Été  ')).toBe('ete')
  })

  it('retire les diacritiques', () => {
    expect(normalizeText('ÉÀÇÜÔÎ')).toBe('eacuoi')
  })

  it('déplie les ligatures', () => {
    expect(normalizeText('Cœur')).toBe('coeur')
    expect(normalizeText('Æther')).toBe('aether')
  })

  it('compacte les espaces internes, y compris insécables', () => {
    expect(normalizeText('van   Gogh\u00a0père')).toBe('van gogh pere')
  })

  it('laisse une chaîne vide inchangée', () => {
    expect(normalizeText('')).toBe('')
  })
})

describe('compareText', () => {
  it('ordonne alphabétiquement sans tenir compte de la casse ni des accents', () => {
    expect(compareText('été', 'Été')).toBe(0)
    expect(compareText('abricot', 'Banane')).toBeLessThan(0)
    expect(compareText('Cerise', 'banane')).toBeGreaterThan(0)
  })
})
