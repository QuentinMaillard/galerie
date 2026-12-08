import { describe, it, expect } from 'vitest'
import { MAX_SCALE, MIN_SCALE, clampTranslation, nextScale } from '../src/renderer/src/viewer/zoom'

describe('nextScale', () => {
  it('agrandit avec la molette vers le haut, réduit vers le bas', () => {
    expect(nextScale(1, -100)).toBeGreaterThan(1)
    expect(nextScale(2, 100)).toBeLessThan(2)
  })

  it('ne descend jamais sous l’échelle naturelle', () => {
    expect(nextScale(1, 100)).toBe(MIN_SCALE)
    expect(nextScale(1.02, 100)).toBe(MIN_SCALE)
  })

  it('ne dépasse jamais le zoom maximal', () => {
    expect(nextScale(MAX_SCALE, -100)).toBe(MAX_SCALE)
  })
})

describe('clampTranslation', () => {
  it('immobilise l’œuvre non zoomée', () => {
    expect(clampTranslation(120, -80, MIN_SCALE, 800, 600)).toEqual({ x: 0, y: 0 })
  })

  it('borne le glissement au débordement réel de l’œuvre', () => {
    expect(clampTranslation(10_000, 10_000, 2, 800, 600)).toEqual({ x: 400, y: 300 })
    expect(clampTranslation(-10_000, -10_000, 2, 800, 600)).toEqual({ x: -400, y: -300 })
  })

  it('laisse passer un glissement encore dans les bornes', () => {
    expect(clampTranslation(120, -80, 2, 800, 600)).toEqual({ x: 120, y: -80 })
  })
})
