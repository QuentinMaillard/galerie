import { describe, it, expect } from 'vitest'
import {
  MAX_SCALE,
  MIN_SCALE,
  clampTranslation,
  maxOffset,
  nextScale
} from '../src/renderer/src/viewer/zoom'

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
    expect(nextScale(3.5, -1000)).toBe(MAX_SCALE)
  })

  it('ignore un geste sans amplitude', () => {
    expect(nextScale(2, 0)).toBe(2)
  })
})

describe('maxOffset', () => {
  it('n’autorise aucun glissement quand l’œuvre zoomée tient dans la fenêtre', () => {
    expect(maxOffset(533, 1280, 2)).toBe(0)
  })

  it('borne le glissement au seul débordement de la fenêtre', () => {
    expect(maxOffset(800, 1280, 2)).toBe(160)
    expect(maxOffset(1600, 1280, 2)).toBe(960)
  })
})

describe('clampTranslation', () => {
  it('immobilise l’œuvre sans débordement', () => {
    expect(clampTranslation(120, -80, 0, 0)).toEqual({ x: 0, y: 0 })
  })

  it('borne le glissement aux débordements fournis', () => {
    expect(clampTranslation(10_000, 10_000, 160, 90)).toEqual({ x: 160, y: 90 })
    expect(clampTranslation(-10_000, -10_000, 160, 90)).toEqual({ x: -160, y: -90 })
  })

  it('laisse passer un glissement encore dans les bornes', () => {
    expect(clampTranslation(120, -80, 160, 90)).toEqual({ x: 120, y: -80 })
  })
})
