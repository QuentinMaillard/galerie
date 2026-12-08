import { describe, it, expect, vi } from 'vitest'
import { mergeTags, toImageMetadata, readImageMetadata } from '../src/main/metadata'
import { exiftool } from 'exiftool-vendored'

vi.mock('exiftool-vendored', () => ({
  exiftool: { read: vi.fn(), end: vi.fn() }
}))

describe('toImageMetadata', () => {
  it('lit les champs XMP de l’application', () => {
    const metadata = toImageMetadata({
      'XMP:Title': '  La Tempête  ',
      'XMP:Creator': 'Anders Zorn',
      'XMP:IntellectualGenre': 'Portrait',
      'XMP:Subject': ['mer', 'nuit'],
      'XMP:Label': 'favori'
    })

    expect(metadata).toEqual({
      title: 'La Tempête',
      artist: 'Anders Zorn',
      genre: 'Portrait',
      tags: ['mer', 'nuit'],
      favorite: true
    })
  })

  it('laisse vides les champs absents', () => {
    expect(toImageMetadata({})).toEqual({
      title: '',
      artist: '',
      genre: '',
      tags: [],
      favorite: false
    })
  })

  it('rejoint les créateurs multiples en une seule ligne', () => {
    expect(toImageMetadata({ 'XMP:Creator': ['Zorn', '  Munch '] }).artist).toBe('Zorn, Munch')
  })

  it('ignore les valeurs non textuelles', () => {
    const metadata = toImageMetadata({ 'XMP:Title': 42, 'XMP:Subject': [7, 'mer'] })
    expect(metadata.title).toBe('')
    expect(metadata.tags).toEqual(['mer'])
  })

  it('reconnaît le favori sans tenir compte de la casse, mais pas une autre étiquette', () => {
    expect(toImageMetadata({ 'XMP:Label': 'FAVORI' }).favorite).toBe(true)
    expect(toImageMetadata({ 'XMP:Label': 'rouge' }).favorite).toBe(false)
    expect(toImageMetadata({ 'XMP:Label': 1 }).favorite).toBe(false)
  })
})

describe('readImageMetadata', () => {
  it('désactive le mode -fast pour ne pas rater les tags après les données image', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({} as never)

    await readImageMetadata('/tmp/oeuvre.jpg')

    expect(exiftool.read).toHaveBeenCalledWith('/tmp/oeuvre.jpg', {
      groupNames: true,
      readArgs: []
    })
  })
})

describe('mergeTags', () => {
  it('fusionne les deux sources sans doublon, insensible à la casse', () => {
    expect(mergeTags(['Mer', 'nuit'], 'mER', ['Orage'])).toEqual(['Mer', 'nuit', 'Orage'])
  })

  it('écarte les valeurs vides ou non textuelles', () => {
    expect(mergeTags(['', '  '], null, undefined, 3, 'mer')).toEqual(['mer'])
  })
})
