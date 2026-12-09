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
    types: ['Gravure'],
    movements: ['Baroque'],
    year: '',
    tags,
    favorite: false
  }
}

function fakeIndex(missing: IndexedFile[]) {
  const stored = new Map<string, ImageMetadata>()
  return {
    missingMetadata: vi.fn(() => missing),
    rememberMetadataBatch: vi.fn(
      (
        _folder: string,
        records: ReadonlyArray<{ file: IndexedFile; metadata: ImageMetadata }>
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

  it('complète chaque œuvre lue depuis son nom avant de l’indexer', async () => {
    const read = vi.fn(async () => metadata(''))
    const current = metadata('')
    const completed = metadata('Van Gogh')
    const refreshed = { ...file('a'), size: 1200 }
    const index = fakeIndex([file('a')])
    const vocabulary = fakeVocabulary()
    const batches: Array<Array<{ id: string; metadata: ImageMetadata }>> = []
    const backfill = vi.fn(async () => ({ metadata: completed, file: refreshed }))

    await warmCatalog('/art', [file('a')], {
      read,
      backfill,
      index,
      vocabulary,
      onProgress: (batch) => batches.push(batch)
    })

    expect(backfill).toHaveBeenCalledWith(file('a'), current)
    expect(index.refreshFile).toHaveBeenCalledWith('/art', refreshed, false)
    expect(index.rememberMetadataBatch).toHaveBeenCalledWith('/art', [
      { file: refreshed, metadata: completed }
    ])
    expect(batches.flat().map((entry) => entry.metadata)).toEqual([completed])
  })

  it('indexe l’état lu quand le remplissage échoue', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const read = vi.fn(async () => metadata('Zorn'))
    const index = fakeIndex([file('a')])
    const vocabulary = fakeVocabulary()
    const backfill = vi.fn(async () => {
      throw new Error('lecture seule')
    })

    try {
      await warmCatalog('/art', [file('a')], { read, backfill, index, vocabulary })

      expect(warn).toHaveBeenCalled()
      expect(index.refreshFile).not.toHaveBeenCalled()
      expect(index.rememberMetadataBatch).toHaveBeenCalledWith('/art', [
        { file: file('a'), metadata: metadata('Zorn') }
      ])
    } finally {
      warn.mockRestore()
    }
  })
})
