import { describe, it, expect, vi } from 'vitest'
import { warmVocabulary } from '../src/main/vocabularyWarmup'
import type { ImageMetadata } from '../src/shared/types'

function metadata(artist: string, tags: string[]): ImageMetadata {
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

function fakeCache() {
  const values = {
    artists: [] as string[],
    types: [] as string[],
    movements: [] as string[],
    tags: [] as string[]
  }
  let warmed = false
  return {
    warmed: () => warmed,
    markWarmed: vi.fn((_folder: string) => {
      warmed = true
    }),
    remember: vi.fn((_folder: string, meta: Partial<ImageMetadata>) => {
      if (meta.artist) values.artists.push(meta.artist)
      for (const type of meta.types ?? []) values.types.push(type)
      for (const movement of meta.movements ?? []) values.movements.push(movement)
      for (const tag of meta.tags ?? []) values.tags.push(tag)
    }),
    values
  }
}

describe('warmVocabulary', () => {
  it('lit chaque fichier et marque le dossier comme construit', async () => {
    const cache = fakeCache()
    const read = vi.fn(async (file: string) =>
      metadata(file.endsWith('/a.jpg') ? 'Zorn' : 'Munch', [file])
    )

    await warmVocabulary(
      '/art',
      [{ path: '/art/a.jpg' }, { path: '/art/b.jpg' }],
      { read, cache: cache as never }
    )

    expect(read).toHaveBeenCalledTimes(2)
    expect(cache.remember).toHaveBeenCalledTimes(2)
    expect(cache.markWarmed).toHaveBeenCalledWith('/art')
    expect(cache.values.artists).toEqual(['Zorn', 'Munch'])
  })

  it('ne relit rien quand le dossier est déjà construit', async () => {
    const cache = fakeCache()
    cache.markWarmed('/art')
    const read = vi.fn(async () => metadata('Zorn', []))

    await warmVocabulary('/art', [{ path: '/art/a.jpg' }], { read, cache: cache as never })

    expect(read).not.toHaveBeenCalled()
  })

  it('poursuit malgré un fichier illisible', async () => {
    const cache = fakeCache()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const read = vi.fn(async (file: string) => {
      if (file.endsWith('/a.jpg')) {
        throw new Error('illisible')
      }
      return metadata('Zorn', ['mer'])
    })

    try {
      await warmVocabulary(
        '/art',
        [{ path: '/art/a.jpg' }, { path: '/art/b.jpg' }],
        { read, cache: cache as never }
      )

      expect(warn).toHaveBeenCalled()
      expect(cache.remember).toHaveBeenCalledTimes(1)
      expect(cache.markWarmed).toHaveBeenCalledWith('/art')
    } finally {
      warn.mockRestore()
    }
  })
})
