import { describe, it, expect } from 'vitest'
import type { ImageEntry, ImageMetadata } from '../src/shared/types'
import { EMPTY_FILTERS, type Filters } from '../src/renderer/src/library/filters'
import { filterImages, selectImages } from '../src/renderer/src/library/select'

function entry(id: string): ImageEntry {
  return {
    id,
    name: `${id}.jpg`,
    relativePath: `${id}.jpg`,
    width: 100,
    height: 100,
    thumbUrl: `thumb://${id}`,
    fullUrl: `image://${id}`,
    addedAt: 1
  }
}

function metadata(overrides: Partial<ImageMetadata> = {}): ImageMetadata {
  return {
    title: '',
    artist: '',
    collection: '',
    types: [],
    movements: [],
    year: '',
    tags: [],
    favorite: false,
    ...overrides
  }
}

const images = [entry('nuit'), entry('jour'), entry('mer')]
const data = new Map<string, ImageMetadata>([
  ['nuit', metadata({ title: 'Nuit étoilée', artist: 'Van Gogh', tags: ['nuit'] })],
  ['jour', metadata({ title: 'Jour', artist: 'Van Gogh', tags: ['jour'] })],
  ['mer', metadata({ title: 'Mer', artist: 'Monet', tags: ['nuit'] })]
])
const favorites = new Set<string>(['mer'])

function filters(overrides: Partial<Filters> = {}): Filters {
  return { ...EMPTY_FILTERS, ...overrides }
}

describe('filterImages', () => {
  it('applique la recherche et les filtres en ET', () => {
    const selected = filterImages(
      images,
      { metadata: data, favorites },
      filters({ tags: ['nuit'] }),
      'gogh'
    )

    expect(selected.map((image) => image.id)).toEqual(['nuit'])
  })

  it('conserve l’ordre reçu, sans trier', () => {
    const selected = filterImages(images, { metadata: data, favorites }, EMPTY_FILTERS, '')

    expect(selected.map((image) => image.id)).toEqual(['nuit', 'jour', 'mer'])
  })
})

describe('selectImages', () => {
  it('filtre puis trie', () => {
    const selected = selectImages(
      images,
      { metadata: data, favorites },
      {
        query: '',
        filters: filters({ artist: 'Van Gogh' }),
        sort: 'title',
        randomRanks: null
      }
    )

    expect(selected.map((image) => image.id)).toEqual(['jour', 'nuit'])
  })

  it('conserve l’ordre relatif du tirage aléatoire après un filtre', () => {
    const ranks = new Map([
      ['mer', 0],
      ['jour', 1],
      ['nuit', 2]
    ])
    const selection = {
      query: '',
      filters: filters({ tags: ['nuit'] }),
      sort: 'random' as const,
      randomRanks: ranks
    }

    expect(selectImages(images, { metadata: data, favorites }, selection).map((i) => i.id)).toEqual([
      'mer',
      'nuit'
    ])
  })

  it('renvoie une liste vide quand rien ne correspond', () => {
    expect(
      selectImages(
        images,
        { metadata: data, favorites },
        { query: 'inconnu', filters: EMPTY_FILTERS, sort: 'addedAt', randomRanks: null }
      )
    ).toEqual([])
  })
})
