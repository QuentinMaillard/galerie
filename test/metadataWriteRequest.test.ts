import { describe, it, expect, vi } from 'vitest'
import { writeMetadataFor } from '../src/main/metadataWriteRequest'

const knownId = 'a'.repeat(64)

function deps(overrides: Partial<Parameters<typeof writeMetadataFor>[2]> = {}) {
  return {
    isValidId: (id: string) => /^[0-9a-f]{64}$/.test(id),
    sourcePath: vi.fn((id: string) => (id === knownId ? '/tmp/oeuvre.jpg' : undefined)),
    write: vi.fn(async () => ({
      title: '',
      artist: '',
      collection: '',
      types: [],
      movements: [],
      year: '',
      tags: [],
      favorite: false,
      comment: ''
    })),
    ...overrides
  }
}

describe('writeMetadataFor', () => {
  it('refuse un identifiant invalide sans toucher au disque', async () => {
    const spies = deps()

    await expect(writeMetadataFor(42, { title: 'A' }, spies)).rejects.toThrow(/invalide/)
    expect(spies.sourcePath).not.toHaveBeenCalled()
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse une image absente du registre', async () => {
    const spies = deps()

    await expect(writeMetadataFor('b'.repeat(64), { title: 'A' }, spies)).rejects.toThrow(
      /inconnue/
    )
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse des modifications qui ne sont pas un objet', async () => {
    const spies = deps()

    await expect(writeMetadataFor(knownId, null, spies)).rejects.toThrow(/invalide/)
    await expect(writeMetadataFor(knownId, ['titre'], spies)).rejects.toThrow(/invalide/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse les champs inconnus', async () => {
    const spies = deps()

    await expect(
      writeMetadataFor(knownId, { title: 'A', label: 'rouge' }, spies)
    ).rejects.toThrow(/invalide/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse un champ texte qui n’est pas une chaîne', async () => {
    const spies = deps()

    await expect(writeMetadataFor(knownId, { artist: 42 }, spies)).rejects.toThrow(/artist/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse des tags qui ne sont pas une liste de chaînes', async () => {
    const spies = deps()

    await expect(writeMetadataFor(knownId, { tags: 'mer' }, spies)).rejects.toThrow(/tags/)
    await expect(writeMetadataFor(knownId, { tags: ['mer', 7] }, spies)).rejects.toThrow(/tags/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse des types ou des mouvements qui ne sont pas des listes de chaînes', async () => {
    const spies = deps()

    await expect(writeMetadataFor(knownId, { types: 'huile' }, spies)).rejects.toThrow(
      /types/
    )
    await expect(
      writeMetadataFor(knownId, { movements: ['Cubisme', 7] }, spies)
    ).rejects.toThrow(/movements/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse une année qui n’est pas un millésime à quatre chiffres', async () => {
    const spies = deps()

    await expect(writeMetadataFor(knownId, { year: 'vers 1888' }, spies)).rejects.toThrow(
      /year/
    )
    await expect(writeMetadataFor(knownId, { year: '88' }, spies)).rejects.toThrow(/year/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse une modification vide', async () => {
    const spies = deps()

    await expect(writeMetadataFor(knownId, {}, spies)).rejects.toThrow(/invalide/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('transmet uniquement les champs fournis au fichier résolu', async () => {
    const spies = deps()

    const written = await writeMetadataFor(
      knownId,
      {
        title: 'La Tempête',
        types: ['Peinture à l’huile'],
        movements: ['Romantisme'],
        year: '1888',
        tags: ['mer']
      },
      spies
    )

    expect(written.id).toBe(knownId)
    expect(written.source).toBe('/tmp/oeuvre.jpg')
    expect(written.metadata).toEqual({
      title: '',
      artist: '',
      collection: '',
      types: [],
      movements: [],
      year: '',
      tags: [],
      favorite: false,
      comment: ''
    })
    expect(written.changes).toEqual({
      title: 'La Tempête',
      types: ['Peinture à l’huile'],
      movements: ['Romantisme'],
      year: '1888',
      tags: ['mer']
    })
    expect(spies.write).toHaveBeenCalledWith('/tmp/oeuvre.jpg', {
      title: 'La Tempête',
      types: ['Peinture à l’huile'],
      movements: ['Romantisme'],
      year: '1888',
      tags: ['mer']
    })
  })

  it('transmet le commentaire comme un champ texte', async () => {
    const spies = deps()

    const written = await writeMetadataFor(knownId, { comment: 'Vue à Orsay' }, spies)

    expect(written.changes).toEqual({ comment: 'Vue à Orsay' })
    expect(spies.write).toHaveBeenCalledWith('/tmp/oeuvre.jpg', {
      comment: 'Vue à Orsay'
    })
  })

  it('transmet la collection comme un champ texte', async () => {
    const spies = deps()

    const written = await writeMetadataFor(knownId, { collection: 'Collection test' }, spies)

    expect(written.changes).toEqual({ collection: 'Collection test' })
    expect(spies.write).toHaveBeenCalledWith('/tmp/oeuvre.jpg', {
      collection: 'Collection test'
    })
  })

  it('propage l’échec d’écriture', async () => {
    const failure = new Error('exiftool a échoué')
    const spies = deps({ write: vi.fn(async () => Promise.reject(failure)) })

    await expect(writeMetadataFor(knownId, { title: 'A' }, spies)).rejects.toBe(failure)
  })
})
