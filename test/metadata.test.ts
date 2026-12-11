import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  mergeTags,
  toImageMetadata,
  readImageMetadata,
  writeFavorite,
  writeMetadata,
  writeMissingFromFilename
} from '../src/main/metadata'
import { defaultFieldSchema } from '../src/shared/fields'
import { exiftool } from 'exiftool-vendored'

vi.mock('exiftool-vendored', () => ({
  exiftool: { read: vi.fn(), write: vi.fn(), end: vi.fn() }
}))

beforeEach(() => vi.clearAllMocks())

const schema = defaultFieldSchema()

describe('toImageMetadata', () => {
  it('lit les champs conventionnés et répartit les mots-clés selon le schéma', () => {
    const metadata = toImageMetadata(
      {
        'XMP:Title': '  La Tempête  ',
        'XMP:Creator': 'Anders Zorn',
        'XMP:Date': [1888],
        'XMP:Subject': [
          'mer',
          'nuit',
          'Mouvement/Impressionnisme',
          'Collection/Collection de la mer',
          'Inconnu/Valeur'
        ],
        'IPTC:Keywords': ['mer', 'Type/Peinture à l’huile'],
        'XMP:Marked': true,
        'XMP:Description': '  Une mer démontée  '
      },
      schema
    )

    expect(metadata).toEqual({
      title: 'La Tempête',
      artist: 'Anders Zorn',
      year: '1888',
      favorite: true,
      comment: 'Une mer démontée',
      tags: ['mer', 'nuit', 'Inconnu/Valeur'],
      fields: {
        collection: ['Collection de la mer'],
        mouvement: ['Impressionnisme'],
        type: ['Peinture à l’huile']
      }
    })
  })

  it('laisse un préfixe inconnu en tag libre et ignore les anciennes propriétés', () => {
    const metadata = toImageMetadata(
      {
        'XMP:Relation': 'Ancienne collection',
        'XMP:Type': ['Ancien type'],
        'XMP:IntellectualGenre': 'Ancien mouvement',
        'XMP:Subject': ['Inconnu/Non déclaré']
      },
      schema
    )

    expect(metadata.fields).toEqual({})
    expect(metadata.tags).toEqual(['Inconnu/Non déclaré'])
  })

  it('laisse vides les champs absents', () => {
    expect(toImageMetadata({})).toEqual({
      title: '',
      artist: '',
      year: '',
      favorite: false,
      comment: '',
      tags: [],
      fields: {}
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

  it('lit un booléen vrai et laisse faux ou une valeur inconnue hors du champ', () => {
    expect(toImageMetadata({ 'XMP:Subject': ['vu-en-vrai/true'] }, schema).fields).toEqual({
      'vu-en-vrai': ['true']
    })
    expect(toImageMetadata({ 'XMP:Subject': ['vu-en-vrai/false'] }, schema).fields).toEqual({})
    const unknown = toImageMetadata({ 'XMP:Subject': ['vu-en-vrai/peut-être'] }, schema)
    expect(unknown.fields).toEqual({})
    expect(unknown.tags).toEqual(['vu-en-vrai/peut-être'])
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

  it('écrit artiste, année et commentaire dans leurs groupes respectifs', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, { artist: 'Zorn', year: '1888', comment: 'Vue à Orsay' })

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      {
        'XMP-dc:Creator': 'Zorn',
        'XMP-dc:Date': '1888',
        'XMP-dc:Description': 'Vue à Orsay'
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

  it('écrit un champ custom en tag préfixé et conserve les tags libres inconnus', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({
      'XMP:Subject': ['mer', 'Inconnu/X', 'Collection/Ancienne'],
      'IPTC:Keywords': ['mer']
    } as never)
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, { fields: { mouvement: ['Impressionnisme'] } }, schema)

    const expected = [
      'mer',
      'Inconnu/X',
      'collection/Ancienne',
      'mouvement/Impressionnisme'
    ]
    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { 'XMP-dc:Subject': expected, 'IPTC:Keywords': expected },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('conserve un booléen inconnu en tag libre lors d’une écriture voisine', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({
      'XMP:Subject': ['vu-en-vrai/peut-être', 'mer']
    } as never)
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, { fields: { mouvement: ['Impressionnisme'] } }, schema)

    const expected = ['vu-en-vrai/peut-être', 'mer', 'mouvement/Impressionnisme']
    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { 'XMP-dc:Subject': expected, 'IPTC:Keywords': expected },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('retire le tag du champ vidé sans toucher aux autres', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({
      'XMP:Subject': ['mer', 'mouvement/Impressionnisme', 'type/Huile'],
      'IPTC:Keywords': []
    } as never)
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, { fields: { mouvement: [] } }, schema)

    const expected = ['mer', 'type/Huile']
    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { 'XMP-dc:Subject': expected, 'IPTC:Keywords': expected },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('pose true et retire le booléen, sans jamais écrire false', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, { fields: { 'vu-en-vrai': ['true'] } }, schema)
    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { 'XMP-dc:Subject': ['vu-en-vrai/true'], 'IPTC:Keywords': ['vu-en-vrai/true'] },
      { writeArgs: ['-overwrite_original', '-P'] }
    )

    vi.mocked(exiftool.write).mockClear()
    await writeMetadata(file, { fields: { 'vu-en-vrai': ['false'] } }, schema)
    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      { 'XMP-dc:Subject': null, 'IPTC:Keywords': null },
      { writeArgs: ['-overwrite_original', '-P'] }
    )
  })

  it('refuse un mot-clé qui dépasserait 64 octets', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await expect(
      writeMetadata(file, { fields: { mouvement: ['a'.repeat(60)] } }, schema)
    ).rejects.toThrow(/dépasse 64 octets/)
    expect(exiftool.write).not.toHaveBeenCalled()
  })

  it('refuse un tag libre qui dépasserait 64 octets', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await expect(
      writeMetadata(file, { tags: ['a'.repeat(65)] })
    ).rejects.toThrow(/dépasse 64 octets/)
    expect(exiftool.write).not.toHaveBeenCalled()
  })

  it('refuse un champ absent du schéma', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await expect(
      writeMetadata(file, { fields: { inconnu: ['valeur'] } }, schema)
    ).rejects.toThrow(/Champ inconnu/)
    expect(exiftool.write).not.toHaveBeenCalled()
  })

  it('supprime les propriétés quand un champ est vidé', async () => {
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    await writeMetadata(file, {
      title: '',
      artist: '   ',
      year: '  ',
      tags: [],
      comment: '   '
    })

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      {
        'XMP-dc:Title': null,
        'XMP-dc:Creator': null,
        'XMP-dc:Date': null,
        'XMP-dc:Subject': null,
        'IPTC:Keywords': null,
        'XMP-dc:Description': null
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

describe('writeMissingFromFilename', () => {
  const file = '/tmp/Claude_Monet_Impression-Sunrise_1872.jpg'
  const writeArgs = { writeArgs: ['-overwrite_original', '-P'] }

  it('relit, complète les champs absents et signale l’écriture', async () => {
    vi.mocked(exiftool.read)
      .mockResolvedValueOnce({} as never)
      .mockResolvedValueOnce({
        'XMP:Title': 'Impression Sunrise',
        'XMP:Creator': 'Claude Monet',
        'XMP:Date': '1872'
      } as never)
    vi.mocked(exiftool.write).mockResolvedValue({} as never)

    const result = await writeMissingFromFilename(file)

    expect(exiftool.write).toHaveBeenCalledWith(
      file,
      {
        'XMP-dc:Title': 'Impression Sunrise',
        'XMP-dc:Creator': 'Claude Monet',
        'XMP-dc:Date': '1872'
      },
      writeArgs
    )
    expect(result.wrote).toBe(true)
    expect(result.metadata).toMatchObject({
      title: 'Impression Sunrise',
      artist: 'Claude Monet',
      year: '1872'
    })
  })

  it('n’écrit rien quand les champs sont déjà renseignés', async () => {
    vi.mocked(exiftool.read).mockResolvedValue({
      'XMP:Title': 'Titre',
      'XMP:Creator': 'Artiste',
      'XMP:Date': 1872
    } as never)

    const result = await writeMissingFromFilename(file)

    expect(exiftool.write).not.toHaveBeenCalled()
    expect(result.wrote).toBe(false)
    expect(result.metadata.title).toBe('Titre')
  })

  it('n’écrase pas un titre écrit juste avant par l’utilisateur', async () => {
    const state: Record<string, unknown> = {}
    const readKeys: Record<string, string> = {
      'XMP-dc:Title': 'XMP:Title',
      'XMP-dc:Creator': 'XMP:Creator',
      'XMP-dc:Date': 'XMP:Date'
    }
    // Imite exiftool : on écrit des noms de groupe complets, on relit les noms
    // courts que le modèle de métadonnées consomme.
    vi.mocked(exiftool.read).mockImplementation((async () => {
      const tags: Record<string, unknown> = {}
      for (const [writeKey, readKey] of Object.entries(readKeys)) {
        if (state[writeKey] !== undefined) {
          tags[readKey] = state[writeKey]
        }
      }
      return tags
    }) as never)
    vi.mocked(exiftool.write).mockImplementation((async (
      _file: string,
      tags: Record<string, unknown>
    ) => {
      for (const [key, value] of Object.entries(tags)) {
        if (value === null) {
          delete state[key]
        } else {
          state[key] = value
        }
      }
      return {}
    }) as never)

    // La file d'écriture applique d'abord l'édition utilisateur, puis la
    // complétion relit cet état : le titre saisi doit survivre.
    const userWrite = writeMetadata(file, { title: 'Titre utilisateur' })
    const completion = writeMissingFromFilename(file)
    await Promise.all([userWrite, completion])

    expect(state['XMP-dc:Title']).toBe('Titre utilisateur')
    expect(state['XMP-dc:Creator']).toBe('Claude Monet')
    expect(state['XMP-dc:Date']).toBe('1872')
  })

  it('propage l’échec d’écriture', async () => {
    const failure = new Error('disque plein')
    vi.mocked(exiftool.read).mockResolvedValue({} as never)
    vi.mocked(exiftool.write).mockRejectedValue(failure)

    await expect(writeMissingFromFilename(file)).rejects.toBe(failure)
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
