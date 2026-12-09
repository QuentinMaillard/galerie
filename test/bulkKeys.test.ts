import { describe, expect, it } from 'vitest'
import { bulkKeyAction } from '../src/renderer/src/library/bulkKeys'

describe('bulkKeyAction', () => {
  it('applique sur Entrée', () => {
    expect(bulkKeyAction('Enter', true)).toBe('apply')
    expect(bulkKeyAction('Enter', false)).toBe('apply')
  })

  it('vide le champ au premier Échap', () => {
    expect(bulkKeyAction('Escape', true)).toBe('clear-field')
  })

  it('quitte la sélection quand le champ est déjà vide', () => {
    expect(bulkKeyAction('Escape', false)).toBe('clear-selection')
  })

  it('laisse passer les autres touches', () => {
    expect(bulkKeyAction('a', true)).toBe('pass')
  })
})
