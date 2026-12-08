import { describe, it, expect } from 'vitest'
import { formatAddedAt, formatAddedPeriod } from '../src/renderer/src/viewer/format'

describe('formatAddedAt', () => {
  it('écrit la date en toutes lettres', () => {
    const localNoon = new Date(2026, 10, 12, 12).getTime()
    expect(formatAddedAt(localNoon)).toBe('12 novembre 2026')
  })

  it('affiche un cadratin si la date manque', () => {
    expect(formatAddedAt(0)).toBe('—')
    expect(formatAddedAt(Number.NaN)).toBe('—')
    expect(formatAddedAt(1e20)).toBe('—')
  })
})

describe('formatAddedPeriod', () => {
  it('donne la période puis la date exacte', () => {
    const localNoon = new Date(2026, 10, 12, 12).getTime()
    expect(formatAddedPeriod(localNoon)).toBe('Novembre 2026 - 12 novembre 2026')
  })

  it("n'affiche rien si la date manque", () => {
    expect(formatAddedPeriod(0)).toBeNull()
    expect(formatAddedPeriod(Number.NaN)).toBeNull()
    expect(formatAddedPeriod(1e20)).toBeNull()
  })
})
