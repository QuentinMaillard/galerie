import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  mergeTags,
  toImageMetadata,
  readImageMetadata,
  writeFavorite,
  writeMetadata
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
      'XMP:Type': ['Peinture à l’huile', 'Gravure'],
      'XMP:IntellectualGenre': 'Impressionnisme; Japonisme',
      'XMP:Date': [1888],
      'XMP:Subject': ['mer', 'nuit'],
      'XMP:Marked': true
    })

    expect(metadata).toEqual({
      title: 'La Tempête',
      artist: 'Anders Zorn',
      types: ['Peinture à l’huile', 'Gravure'],
      movements: ['Impressionnisme', 'Japonisme'],
      year: '1888',
      tags: ['mer', 'nuit'],
      favorite: true
    })
  })

  it('laisse vides les champs absents', () => {
    expect(toImageMetadata({})).toEqual({
      title: '',
      artist: '',
      types: [],
      movements: [],
      year: '',
      tags: [],
      favorite: false
    })
  })

  it('tolère une année en nombre, en texte ou en date structurée', () => {
    expect(toImageMetadata({ 'XMP:Date': 1888 }).year).toBe('1888')
    expect(toImageMetadata({ 'XMP:Date': 'vers 1888' }).year).toBe('1888')
    expect(toImageMetadata({ 'XMP:Date': { year: 1888 } }).year).toBe('1888')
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

describe('writeMetadata', () => {
  const file = '/tmp/oeuvre.jpg'

  // L'écriture relit l'état réel du fichier dans la même tâche sérialisée.
  beforeEach(() => {
    vi.mocked(exiftool.read).mockResolvedValue({} as never)
  })

  it('n’écrit que le champ fourni, dans son groupe XMP exact', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, { title: '  La Tempête  ' })

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { 'XMP-dc:Title': 'La Tempête' },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('écrit artiste, types, mouvements et année dans leurs groupes respectifs', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, {
      artist: 'Zorn',
      types: ['Peinture à l’huile', 'Gravure', 'peinture à l’huile'],
      movements: ['Impressionnisme', 'Japonisme'],
      year: '1888'
    })

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      {
        'XMP-dc:Creator': 'Zorn',
        'XMP-dc:Type': ['Peinture à l’huile', 'Gravure'],
        'XMP-iptcCore:IntellectualGenre': 'Impressionnisme; Japonisme',
        'XMP-dc:Date': '1888'
      },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('écrit les tags dans XMP et IPTC, sans doublon', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, { tags: ['Mer', 'nuit', 'mer', '  '] })

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { 'XMP-dc:Subject': ['Mer', 'nuit'], 'IPTC:Keywords': ['Mer', 'nuit'] },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('supprime les propriétés quand un champ est vidé', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, {
      title: '',
      artist: '   ',
      types: [],
      movements: [],
      year: '  ',
      tags: []
    })

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      {
        'XMP-dc:Title': null,
        'XMP-dc:Creator': null,
        'XMP-dc:Type': null,
        'XMP-iptcCore:IntellectualGenre': null,
        'XMP-dc:Date': null,
        'XMP-dc:Subject': null,
        'IPTC:Keywords': null
      },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('n’écrit rien sans champ fourni', async () => {
    await writeMetadata(file, {})

    expect(exiftool.write).not.toHaveBeenCalled()
  })

  it('relit les métadonnées dans la même tâche après écriture', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)
    vi.mocked(exiftool.read).mockResolvedValue({ 'XMP:Title': 'La Tempête' } as never)

    const metadata = await writeMetadata(file, { title: 'La Tempête' })

    expect(metadata.title).toBe('La Tempête')
    expect(exiftool.read).toHaveBeenCalledWith(file, { groupNames: true, readArgs: [] })
  })

  it('sérialise deux écritures sur le même fichier', async () => {
    let resolveFirst!: (value: unknown) => void
    const first = new Promise((resolve) => {
      resolveFirst = resolve
    })
    let calls = 0
    vi.mocked(exiftool.write).mockImplementation(() => {
      calls++
      return (calls === 1 ? first : Promise.resolve({})) as never
    })

    const a = writeMetadata(file, { title: 'A' })
    const b = writeMetadata(file, { artist: 'B' })
    await vi.waitFor(() => expect(calls).toBe(1))
    expect(calls).toBe(1)

    resolveFirst({})
    await Promise.all([a, b])
    expect(calls).toBe(2)
  })

  it('propage l’échec d’écriture', async () => {
    const failure = new Error('disque plein')
    vi.mocked(exiftool.write).mockRejectedValue(failure)

    await expect(writeMetadata(file, { title: 'A' })).rejects.toBe(failure)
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
