import { describe, expect, it } from 'vitest'
import {
  DEFAULT_IMAGE_WIDTH,
  DEFAULT_SLIDE_SECONDS,
  DEFAULT_VAULT_SETTINGS,
  IMAGE_WIDTH_MAX,
  IMAGE_WIDTH_MIN,
  SLIDE_SECONDS_CHOICES,
  mergeVaultSettings,
  normalizeImageWidth,
  normalizeSlideSeconds,
  normalizeVaultSettings
} from '../src/shared/settings'

describe('normalizeSlideSeconds', () => {
  it('accepte les durées proposées', () => {
    for (const seconds of SLIDE_SECONDS_CHOICES) {
      expect(normalizeSlideSeconds(seconds)).toBe(seconds)
    }
  })

  it('retombe sur la durée par défaut pour toute autre valeur', () => {
    expect(normalizeSlideSeconds(12)).toBe(DEFAULT_SLIDE_SECONDS)
    expect(normalizeSlideSeconds('5')).toBe(DEFAULT_SLIDE_SECONDS)
    expect(normalizeSlideSeconds(undefined)).toBe(DEFAULT_SLIDE_SECONDS)
  })
})

describe('normalizeImageWidth', () => {
  it('arrondit au pas et borne la largeur', () => {
    expect(normalizeImageWidth(304)).toBe(300)
    expect(normalizeImageWidth(305)).toBe(310)
    expect(normalizeImageWidth(0)).toBe(IMAGE_WIDTH_MIN)
    expect(normalizeImageWidth(900)).toBe(900)
    expect(normalizeImageWidth(1200)).toBe(IMAGE_WIDTH_MAX)
  })

  it('retombe sur la largeur par défaut pour une valeur non numérique', () => {
    expect(normalizeImageWidth('300')).toBe(DEFAULT_IMAGE_WIDTH)
    expect(normalizeImageWidth(Number.NaN)).toBe(DEFAULT_IMAGE_WIDTH)
    expect(normalizeImageWidth(Number.POSITIVE_INFINITY)).toBe(DEFAULT_IMAGE_WIDTH)
    expect(normalizeImageWidth(null)).toBe(DEFAULT_IMAGE_WIDTH)
  })
})

describe('normalizeVaultSettings', () => {
  it('complète les champs absents et ignore les champs inconnus', () => {
    expect(normalizeVaultSettings({ slideshowSeconds: 10, theme: 'sombre' })).toEqual({
      slideshowSeconds: 10,
      imageWidth: DEFAULT_IMAGE_WIDTH
    })
  })

  it('retombe sur les défauts pour une valeur qui n’est pas un objet', () => {
    expect(normalizeVaultSettings('n’importe quoi')).toEqual(DEFAULT_VAULT_SETTINGS)
    expect(normalizeVaultSettings(null)).toEqual(DEFAULT_VAULT_SETTINGS)
  })
})

describe('mergeVaultSettings', () => {
  const current = { slideshowSeconds: 5, imageWidth: 320 }

  it('ne touche que les champs nommés par le patch', () => {
    expect(mergeVaultSettings(current, { imageWidth: 400 })).toEqual({
      slideshowSeconds: 5,
      imageWidth: 400
    })
  })

  it('revient au défaut quand le patch nomme une valeur invalide', () => {
    expect(mergeVaultSettings(current, { imageWidth: 'large' })).toEqual({
      slideshowSeconds: 5,
      imageWidth: DEFAULT_IMAGE_WIDTH
    })
  })

  it('conserve l’état courant quand le patch ne nomme aucun champ connu', () => {
    expect(mergeVaultSettings(current, { theme: 'sombre' })).toEqual(current)
    expect(mergeVaultSettings(current, null)).toEqual(current)
  })

  it('ne modifie pas l’état courant', () => {
    mergeVaultSettings(current, { slideshowSeconds: 20 })
    expect(current).toEqual({ slideshowSeconds: 5, imageWidth: 320 })
  })
})
