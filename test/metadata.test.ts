import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  mergeTags,
  toImageMetadata,
  readImageMetadata,
  writeFavorite
} from '../src/main/metadata'
import { exiftool } from 'exiftool-vendored'

vi.mock('exiftool-vendored', () => ({
  exiftool: { read: vi.fn(), write: vi.fn(), end: vi.fn() }
}))

beforeEach(() => vi.clearAllMocks())

describe('toImageMetadata', () => {
  it('lit les champs XMP de l’application', () => {
    const metadata = toImageMetadata({
      'XMP:Title': '  La Tempête  ',
      'XMP:Creator': 'Anders Zorn',
      'XMP:IntellectualGenre': 'Portrait',
      'XMP:Subject': ['mer', 'nuit'],
      'XMP:Marked': true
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

  it('reconnaît Marked en booléen ou en texte, et ignore l’étiquette couleur', () => {
    expect(toImageMetadata({ 'XMP:Marked': true }).favorite).toBe(true)
    expect(toImageMetadata({ 'XMP:Marked': 'TRUE' }).favorite).toBe(true)
    expect(toImageMetadata({ 'XMP:Marked': 1 }).favorite).toBe(true)
    expect(toImageMetadata({ 'XMP:Marked': false }).favorite).toBe(false)
    expect(toImageMetadata({ 'XMP:Marked': 'non' }).favorite).toBe(false)
    expect(toImageMetadata({ 'XMP:Label': 'favori' }).favorite).toBe(false)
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

describe('writeFavorite', () => {
  const file = '/tmp/oeuvre.jpg'

  it('écrit Marked avec -overwrite_original et en préservant mtime', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({} as never)
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeFavorite(file, true)

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { Marked: true },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('n’écrit rien si le favori est déjà dans l’état demandé', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({ 'XMP:Marked': true } as never)

    await writeFavorite(file, true)

    expect(exiftool.write).not.toHaveBeenCalled()
  })

  it('supprime Marked au retrait', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({ 'XMP:Marked': true } as never)
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeFavorite(file, false)

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { Marked: null },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('ne touche pas à une étiquette couleur préexistante', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({ 'XMP:Label': 'rouge' } as never)
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeFavorite(file, true)

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { Marked: true },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('propage l’échec d’écriture', async () => {
    const failure = new Error('disque plein')
    vi.mocked(exiftool.read).mockResolvedValue({} as never)
    vi.mocked(exiftool.write).mockRejectedValue(failure)

    await expect(writeFavorite(file, true)).rejects.toBe(failure)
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
