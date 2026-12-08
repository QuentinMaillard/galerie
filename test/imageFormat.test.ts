import { describe, it, expect } from 'vitest'
import { mimeTypeFor, needsTranscoding } from '../src/main/imageFormat'

describe('mimeTypeFor', () => {
  it('associe chaque format supporté à son type MIME', () => {
    expect(mimeTypeFor('a.jpg')).toBe('image/jpeg')
    expect(mimeTypeFor('a.jpeg')).toBe('image/jpeg')
    expect(mimeTypeFor('a.png')).toBe('image/png')
    expect(mimeTypeFor('a.webp')).toBe('image/webp')
    expect(mimeTypeFor('a.tiff')).toBe('image/tiff')
  })

  it('ignore la casse de l’extension', () => {
    expect(mimeTypeFor('TABLEAU.JPG')).toBe('image/jpeg')
    expect(mimeTypeFor('TABLEAU.TIFF')).toBe('image/tiff')
  })

  it('refuse un format inconnu plutôt que de deviner', () => {
    expect(() => mimeTypeFor('a.gif')).toThrow(/non pris en charge/)
  })
})

describe('needsTranscoding', () => {
  it('ne transcode que le TIFF, que Chromium ne décode pas', () => {
    expect(needsTranscoding('a.tiff')).toBe(true)
    expect(needsTranscoding('a.TIFF')).toBe(true)
    expect(needsTranscoding('a.jpg')).toBe(false)
    expect(needsTranscoding('a.png')).toBe(false)
    expect(needsTranscoding('a.webp')).toBe(false)
  })
})
