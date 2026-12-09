import { describe, it, expect, vi } from 'vitest'
import { backfillMetadataFor } from '../src/main/metadataBackfillRequest'
import type { ImageMetadata, MetadataChanges } from '../src/shared/types'

const knownId = 'a'.repeat(64)
const empty: ImageMetadata = {
  title: '',
  artist: '',
  collection: '',
  types: [],
  movements: [],
  year: '',
  tags: [],
  favorite: false
}

function deps(overrides: Partial<Parameters<typeof backfillMetadataFor>[1]> = {}) {
  return {
    isValidId: (id: string) => /^[0-9a-f]{64}$/.test(id),
    sourcePath: vi.fn((id: string) =>
      id === knownId ? '/tmp/Claude_Monet_Impression-Sunrise_1872.jpg' : undefined
    ),
    read: vi.fn(async () => empty),
    write: vi.fn(async (_file: string, changes: MetadataChanges) => ({
      ...empty,
      ...changes
    })),
    ...overrides
  }
}

describe('backfillMetadataFor', () => {
  it('refuse un identifiant invalide sans lire ni écrire', async () => {
    const spies = deps()

    await expect(backfillMetadataFor(42, spies)).rejects.toThrow(/invalide/)
    await expect(backfillMetadataFor('pas-un-sha', spies)).rejects.toThrow(/invalide/)

    expect(spies.read).not.toHaveBeenCalled()
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse une image absente du registre', async () => {
    const spies = deps()

    await expect(backfillMetadataFor('b'.repeat(64), spies)).rejects.toThrow(/inconnue/)
    expect(spies.read).not.toHaveBeenCalled()
  })

  it('lit, complète et rend les métadonnées', async () => {
    const spies = deps()

    await expect(backfillMetadataFor(knownId, spies)).resolves.toMatchObject({
      id: knownId,
      source: '/tmp/Claude_Monet_Impression-Sunrise_1872.jpg',
      metadata: {
        title: 'Impression Sunrise',
        artist: 'Claude Monet',
        year: '1872'
      }
    })
    expect(spies.write).toHaveBeenCalledOnce()
  })

  it('ne réécrit pas un fichier déjà renseigné', async () => {
    const spies = deps({
      read: vi.fn(async () => ({
        ...empty,
        title: 'Titre',
        artist: 'Artiste',
        year: '1872'
      }))
    })

    await backfillMetadataFor(knownId, spies)

    expect(spies.write).not.toHaveBeenCalled()
  })

  it('propage l’échec de lecture', async () => {
    const readFailure = new Error('lecture refusée')
    await expect(
      backfillMetadataFor(knownId, deps({ read: vi.fn(async () => Promise.reject(readFailure)) }))
    ).rejects.toBe(readFailure)
  })

  it('rend les métadonnées intactes quand l’écriture échoue', async () => {
    const writeFailure = new Error('écriture refusée')
    const spies = deps({ write: vi.fn(async () => Promise.reject(writeFailure)) })

    await expect(backfillMetadataFor(knownId, spies)).resolves.toMatchObject({
      id: knownId,
      metadata: empty,
      writeError: writeFailure
    })
  })

  it('privilégie l’opération atomique quand elle est fournie', async () => {
    const backfill = vi.fn(async () => ({
      metadata: { ...empty, title: 'Impression Sunrise' },
      wrote: true
    }))
    const spies = deps({ backfill })

    await expect(backfillMetadataFor(knownId, spies)).resolves.toMatchObject({
      id: knownId,
      metadata: { title: 'Impression Sunrise' },
      wrote: true
    })
    expect(backfill).toHaveBeenCalledWith(
      '/tmp/Claude_Monet_Impression-Sunrise_1872.jpg'
    )
    expect(spies.read).not.toHaveBeenCalled()
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('relit l’état intact quand l’opération atomique échoue', async () => {
    const writeFailure = new Error('écriture refusée')
    const spies = deps({
      backfill: vi.fn(async () => Promise.reject(writeFailure))
    })

    await expect(backfillMetadataFor(knownId, spies)).resolves.toMatchObject({
      id: knownId,
      metadata: empty,
      writeError: writeFailure,
      wrote: false
    })
  })
})
