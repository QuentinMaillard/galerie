import { describe, it, expect } from 'vitest'
import { formatAddedAt } from '../src/renderer/src/viewer/format'

describe('formatAddedAt', () => {
  it('écrit la date en toutes lettres', () => {
    const localNoon = new Date(2026, 10, 12, 12).getTime()
    expect(formatAddedAt(localNoon)).toBe('12 novembre 2026')
  })

  it('affiche un cadratin si la date manque', () => {
    expect(formatAddedAt(0)).toBe('—')
    expect(formatAddedAt(Number.NaN)).toBe('—')
  })
})
