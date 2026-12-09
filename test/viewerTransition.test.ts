import { describe, expect, it } from 'vitest'
import {
  containRect,
  isMostlyVisible,
  resolveExitTarget,
  transformBetween
} from '../src/renderer/src/viewer/transition'
import type { Rect } from '../src/renderer/src/viewer/transition'

const viewport: Rect = { left: 0, top: 0, width: 1000, height: 1000 }

function expectRect(actual: Rect, expected: Rect): void {
  expect(actual.left).toBeCloseTo(expected.left, 5)
  expect(actual.top).toBeCloseTo(expected.top, 5)
  expect(actual.width).toBeCloseTo(expected.width, 5)
  expect(actual.height).toBeCloseTo(expected.height, 5)
}

describe('containRect', () => {
  const container: Rect = { left: 0, top: 0, width: 200, height: 100 }

  it('pose une image paysage sur toute la hauteur', () => {
    expectRect(containRect(container, 4 / 3), {
      left: 100 / 3,
      top: 0,
      width: 400 / 3,
      height: 100
    })
  })

  it('pose une image portrait sur toute la hauteur, centrée', () => {
    expectRect(containRect(container, 1 / 2), {
      left: 75,
      top: 0,
      width: 50,
      height: 100
    })
  })

  it('centre une image carrée', () => {
    expectRect(containRect(container, 1), {
      left: 50,
      top: 0,
      width: 100,
      height: 100
    })
  })

  it('retourne un rectangle vide pour un conteneur vide', () => {
    expectRect(containRect({ left: 12, top: 34, width: 0, height: 100 }, 1), {
      left: 12,
      top: 34,
      width: 0,
      height: 0
    })
  })

  it('retourne un rectangle vide pour un ratio invalide', () => {
    for (const ratio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expectRect(containRect(container, ratio), {
        left: 0,
        top: 0,
        width: 0,
        height: 0
      })
    }
  })
})

describe('transformBetween', () => {
  const from: Rect = { left: 10, top: 20, width: 100, height: 50 }

  it('reste identique sur la même boîte', () => {
    expect(transformBetween(from, from)).toEqual({
      dx: 0,
      dy: 0,
      scaleX: 1,
      scaleY: 1
    })
  })

  it('traduit sans mettre à l’échelle', () => {
    expect(transformBetween(from, { ...from, left: 30, top: 50 })).toEqual({
      dx: 20,
      dy: 30,
      scaleX: 1,
      scaleY: 1
    })
  })

  it('met à l’échelle uniformément', () => {
    expect(
      transformBetween(from, { left: 10, top: 20, width: 200, height: 100 })
    ).toEqual({ dx: 0, dy: 0, scaleX: 2, scaleY: 2 })
  })

  it('met à l’échelle de façon non uniforme', () => {
    expect(
      transformBetween(from, { left: 10, top: 20, width: 50, height: 100 })
    ).toEqual({ dx: 0, dy: 0, scaleX: 0.5, scaleY: 2 })
  })
})

describe('isMostlyVisible', () => {
  it('accepte un rectangle entièrement dans le viewport', () => {
    expect(isMostlyVisible({ left: 100, top: 100, width: 200, height: 200 }, viewport)).toBe(true)
  })

  it('accepte un rectangle majoritairement visible', () => {
    expect(isMostlyVisible({ left: 850, top: 100, width: 200, height: 200 }, viewport)).toBe(true)
  })

  it('refuse un rectangle majoritairement hors champ', () => {
    expect(isMostlyVisible({ left: 950, top: 100, width: 200, height: 200 }, viewport)).toBe(false)
  })

  it('refuse un rectangle hors écran', () => {
    expect(isMostlyVisible({ left: 1200, top: 100, width: 200, height: 200 }, viewport)).toBe(false)
  })
})

describe('resolveExitTarget', () => {
  const from: Rect = { left: 350, top: 300, width: 300, height: 100 }

  it('vise la vignette quand elle est visible', () => {
    const thumb: Rect = { left: 100, top: 600, width: 150, height: 50 }
    expect(resolveExitTarget(from, thumb, viewport)).toEqual({
      mode: 'move',
      to: thumb
    })
  })

  it('fond au centre quand la vignette est absente', () => {
    expect(resolveExitTarget(from, null, viewport)).toEqual({
      mode: 'fade',
      to: { left: 350, top: 450, width: 300, height: 100 }
    })
  })

  it('fond au centre quand la vignette est hors écran', () => {
    const thumb: Rect = { left: 100, top: 1200, width: 150, height: 50 }
    expect(resolveExitTarget(from, thumb, viewport)).toEqual({
      mode: 'fade',
      to: { left: 350, top: 450, width: 300, height: 100 }
    })
  })
})
