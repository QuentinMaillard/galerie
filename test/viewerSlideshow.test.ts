import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SLIDE_SECONDS,
  SLIDE_FADE_MS,
  slideDurationMs,
  wrapSlideIndex
} from '../src/renderer/src/viewer/slideshow'

describe('slideDurationMs', () => {
  it('convertit les durées admises en millisecondes', () => {
    expect(slideDurationMs(5)).toBe(5000)
    expect(slideDurationMs(20)).toBe(20000)
    expect(slideDurationMs(30)).toBe(30000)
  })

  it('retombe sur trois secondes et demie sans réglage lisible', () => {
    expect(DEFAULT_SLIDE_SECONDS).toBe(3.5)
    expect(slideDurationMs()).toBe(3500)
    expect(slideDurationMs(null)).toBe(3500)
    expect(slideDurationMs(12)).toBe(3500)
  })
})

describe('wrapSlideIndex', () => {
  it('passe de la dernière à la première', () => {
    expect(wrapSlideIndex(4, 1, 5)).toBe(0)
  })

  it('passe de la première à la dernière', () => {
    expect(wrapSlideIndex(0, -1, 5)).toBe(4)
  })

  it('reste sur place avec une seule œuvre', () => {
    expect(wrapSlideIndex(0, 1, 1)).toBe(0)
  })

  it('ne divise pas par zéro sur une série vide', () => {
    expect(wrapSlideIndex(0, 1, 0)).toBe(0)
  })
})

describe('fondu', () => {
  it('dure une seconde et demie', () => {
    expect(SLIDE_FADE_MS).toBe(1500)
  })
})
