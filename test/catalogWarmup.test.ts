import { describe, it, expect, vi } from 'vitest'
import { warmCatalog } from '../src/main/catalogWarmup'
import type { IndexedFile } from '../src/main/libraryIndex'
import type { ImageMetadata } from '../src/shared/types'

function file(id: string): IndexedFile {
  return {
    id,
    path: `/art/${id}.jpg`,
    size: 1000,
    mtimeMs: 1_800_000_000_000,
    birthtimeMs: 1_700_000_000_000
  }
}

function metadata(artist: string, tags: string[] = []): ImageMetadata {
  return {
    title: '',
    artist,
    year: '',
    tags,
    favorite: false,
    comment: '',
    fields: { type: ['Gravure'], mouvement: ['Baroque'] }
  }
}

function fakeIndex(missing: IndexedFile[]) {
  const stored = new Map<string, ImageMetadata>()
  return {
    missingMetadata: vi.fn(() => missing),
    rememberMetadataBatch: vi.fn(
      (
        _folder: string,
        records: ReadonlyArray<{
          file: IndexedFile
          metadata: ImageMetadata
          backfilled: boolean
        }>
      ) => {
        for (const record of records) {
          stored.set(record.file.id, record.metadata)
        }
        return new Set(records.map((record) => record.file.path))
      }
    ),
    flush: vi.fn(),
    metadataMap: vi.fn(() => stored),
    refreshFile: vi.fn()
  }
}

function fakeVocabulary() {
  let warmed = false
  return {
    warmed: () => warmed,
    markWarmed: vi.fn((_folder: string) => {
      warmed = true
    }),
    remember: vi.fn(),
    flush: vi.fn()
  }
}

describe('warmCatalog', () => {
  it('ne lit que les entrées sans métadonnées', async () => {
    const index = fakeIndex([file('b')])
    const vocabulary = fakeVocabulary()
    const read = vi.fn(async () => metadata('Zorn'))

    await warmCatalog('/art', [file('a'), file('b')], {
      read,
      index,
      vocabulary
    })

    expect(read).toHaveBeenCalledTimes(1)
    expect(read).toHaveBeenCalledWith('/art/b.jpg')
    expect(index.rememberMetadataBatch).toHaveBeenCalledTimes(1)
    expect(vocabulary.remember).toHaveBeenCalledWith('/art', metadata('Zorn'), false)
    expect(vocabulary.markWarmed).toHaveBeenCalledWith('/art')
    expect(index.flush).toHaveBeenCalled()
  })

  it('ne relit rien quand le catalogue est complet', async () => {
    const index = fakeIndex([])
    const vocabulary = fakeVocabulary()
    vocabulary.markWarmed('/art')
    const read = vi.fn(async () => metadata('Zorn'))

    await warmCatalog('/art', [file('a')], { read, index, vocabulary })

    expect(read).not.toHaveBeenCalled()
    expect(index.flush).not.toHaveBeenCalled()
  })

  it('reconstruit le vocabulaire depuis le catalogue sans relire les fichiers', async () => {
    const index = fakeIndex([])
    const existing = metadata('Munch', ['nuit'])
    index.metadataMap.mockReturnValue(new Map([['a', existing]]))
    const vocabulary = fakeVocabulary()
    const read = vi.fn(async () => metadata('Zorn'))

    await warmCatalog('/art', [file('a')], { read, index, vocabulary })

    expect(read).not.toHaveBeenCalled()
    expect(vocabulary.remember).toHaveBeenCalledWith('/art', existing, false)
    expect(vocabulary.flush).toHaveBeenCalled()
    expect(vocabulary.markWarmed).toHaveBeenCalledWith('/art')
  })

  it('réinjecte le vocabulaire connu même s’il reste des fichiers à lire', async () => {
    const index = fakeIndex([file('b')])
    const existing = metadata('Munch', ['nuit'])
    index.metadataMap.mockReturnValue(new Map([['a', existing]]))
    const vocabulary = fakeVocabulary()
    const read = vi.fn(async () => metadata('Zorn'))

    await warmCatalog('/art', [file('a'), file('b')], { read, index, vocabulary })

    expect(vocabulary.remember).toHaveBeenNthCalledWith(1, '/art', existing, false)
    expect(vocabulary.remember).toHaveBeenNthCalledWith(2, '/art', metadata('Zorn'), false)
    expect(vocabulary.markWarmed).toHaveBeenCalledWith('/art')
  })

  it('regroupe les écritures et la progression par lots', async () => {
    const entries = Array.from({ length: 51 }, (_, index) => file(`f${index}`))
    const index = fakeIndex(entries)
    const vocabulary = fakeVocabulary()
    const batches: number[] = []
    const read = vi.fn(async () => metadata('Zorn'))

    await warmCatalog('/art', entries, {
      read,
      index,
      vocabulary,
      onProgress: (batch) => batches.push(batch.length)
    })

    expect(index.flush).toHaveBeenCalledTimes(2)
    expect(batches.reduce((total, size) => total + size, 0)).toBe(51)
    expect(batches).toEqual([50, 1])
  })

  it('poursuit malgré un fichier illisible et ne l’enregistre pas', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const index = fakeIndex([file('a'), file('b')])
    const vocabulary = fakeVocabulary()
    const read = vi.fn(async (path: string) => {
      if (path.endsWith('/a.jpg')) {
        throw new Error('illisible')
      }
      return metadata('Zorn')
    })

    try {
      await warmCatalog('/art', [file('a'), file('b')], { read, index, vocabulary })

      expect(warn).toHaveBeenCalled()
      expect(index.rememberMetadataBatch).toHaveBeenCalledTimes(1)
      expect(vocabulary.markWarmed).toHaveBeenCalledWith('/art')
    } finally {
      warn.mockRestore()
    }
  })

  it('poursuit malgré un cache de vocabulaire en échec', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const index = fakeIndex([file('a')])
    const vocabulary = fakeVocabulary()
    vocabulary.flush.mockImplementation(() => {
      throw new Error('disque plein')
    })
    vocabulary.markWarmed.mockImplementation(() => {
      throw new Error('disque plein')
    })
    const read = vi.fn(async () => metadata('Zorn'))

    try {
      await expect(
        warmCatalog('/art', [file('a')], { read, index, vocabulary })
      ).resolves.toBeUndefined()

      expect(index.rememberMetadataBatch).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenCalledWith('Vocabulaire non enregistré', expect.any(Error))
    } finally {
      warn.mockRestore()
    }
  })

  it('complète chaque œuvre depuis son nom sans double lecture', async () => {
    const read = vi.fn(async () => metadata(''))
    const completed = metadata('Van Gogh')
    const refreshed = { ...file('a'), size: 1200 }
    const index = fakeIndex([file('a')])
    const vocabulary = fakeVocabulary()
    const batches: Array<Array<{ id: string; metadata: ImageMetadata }>> = []
    const backfill = vi.fn(async () => ({
      metadata: completed,
      file: refreshed,
      backfilled: true
    }))

    await warmCatalog('/art', [file('a')], {
      read,
      backfill,
      index,
      vocabulary,
      onProgress: (batch) => batches.push(batch)
    })

    // Le backfill atomique a lu lui-même : le warmup ne relit pas avant.
    expect(backfill).toHaveBeenCalledWith(file('a'))
    expect(read).not.toHaveBeenCalled()
    expect(index.refreshFile).toHaveBeenCalledWith('/art', refreshed, false)
    expect(index.rememberMetadataBatch).toHaveBeenCalledWith('/art', [
      { file: refreshed, metadata: completed, backfilled: true }
    ])
    expect(batches.flat().map((entry) => entry.metadata)).toEqual([completed])
  })

  it('marque la lecture comme complète quand aucun backfill n’est fourni', async () => {
    const index = fakeIndex([file('a')])
    const vocabulary = fakeVocabulary()
    const read = vi.fn(async () => metadata('Zorn'))

    await warmCatalog('/art', [file('a')], { read, index, vocabulary })

    expect(read).toHaveBeenCalledWith('/art/a.jpg')
    expect(index.rememberMetadataBatch).toHaveBeenCalledWith('/art', [
      { file: file('a'), metadata: metadata('Zorn'), backfilled: true }
    ])
  })

  it('retente un remplissage échoué au préchauffage suivant', async () => {
    const stored = new Map<string, { metadata: ImageMetadata; backfilled: boolean }>()
    const index = {
      missingMetadata: vi.fn((_folder: string, entries: readonly IndexedFile[]) =>
        entries.filter((entry) => !stored.get(entry.path)?.backfilled)
      ),
      rememberMetadataBatch: vi.fn(
        (
          _folder: string,
          records: ReadonlyArray<{
            file: IndexedFile
            metadata: ImageMetadata
            backfilled: boolean
          }>
        ) => {
          for (const record of records) {
            stored.set(record.file.path, {
              metadata: record.metadata,
              backfilled: record.backfilled
            })
          }
          return new Set(records.map((record) => record.file.path))
        }
      ),
      flush: vi.fn(),
      metadataMap: vi.fn(() => new Map<string, ImageMetadata>()),
      refreshFile: vi.fn()
    }
    const vocabulary = fakeVocabulary()
    const read = vi.fn(async () => metadata(''))
    let fail = true
    const backfill = vi.fn(async (current: IndexedFile) => {
      if (fail) {
        // Le backfill de production relit l'état intact et rend le drapeau
        // faux : c'est ce que le warmup doit enregistrer.
        return { metadata: metadata(''), file: current, backfilled: false }
      }
      return { metadata: metadata(''), file: current, backfilled: true }
    })

    await warmCatalog('/art', [file('a')], { read, backfill, index, vocabulary })
    expect(backfill).toHaveBeenCalledTimes(1)
    expect(read).not.toHaveBeenCalled()
    expect(stored.get('/art/a.jpg')?.backfilled).toBe(false)

    fail = false
    await warmCatalog('/art', [file('a')], { read, backfill, index, vocabulary })
    expect(backfill).toHaveBeenCalledTimes(2)
    expect(stored.get('/art/a.jpg')?.backfilled).toBe(true)

    // Une fois le succès enregistré, le fichier n'est plus relu.
    await warmCatalog('/art', [file('a')], { read, backfill, index, vocabulary })
    expect(backfill).toHaveBeenCalledTimes(2)
  })
})
