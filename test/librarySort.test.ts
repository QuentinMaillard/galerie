import { describe, it, expect } from 'vitest'
import type { ImageEntry, ImageMetadata } from '../src/shared/types'
import { sortImages } from '../src/renderer/src/library/sort'

function entry(id: string, addedAt: number, name = `${id}.jpg`): ImageEntry {
  return {
    id,
    name,
    relativePath: `${id}.jpg`,
    width: 100,
    height: 100,
    thumbUrl: `thumb://${id}`,
    fullUrl: `image://${id}`,
    addedAt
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

function catalog(entries: Record<string, ImageMetadata>): Map<string, ImageMetadata> {
  return new Map(Object.entries(entries))
}

describe('sortImages', () => {
  it('trie par date d’ajout, la plus récente d’abord', () => {
    const images = [entry('old', 10), entry('new', 30), entry('middle', 20)]

    expect(
      sortImages(images, new Map(), 'addedAt', null).map((image) => image.id)
    ).toEqual(['new', 'middle', 'old'])
  })

  it('trie par artiste et relègue les artistes vides en fin', () => {
    const images = [entry('z', 1), entry('a', 1), entry('empty', 1)]
    const data = catalog({
      z: metadata({ artist: 'Zola' }),
      a: metadata({ artist: 'Apollinaire' }),
      empty: metadata({ artist: '  ' })
    })

    expect(sortImages(images, data, 'artist', null).map((image) => image.id)).toEqual([
      'a',
      'z',
      'empty'
    ])
  })

  it('trie par titre et retombe sur le nom du fichier sans titre', () => {
    const images = [entry('b', 1, 'Bravo'), entry('a', 1, 'Alpha'), entry('c', 1)]
    const data = catalog({ c: metadata({ title: 'Charme' }) })

    expect(sortImages(images, data, 'title', null).map((image) => image.id)).toEqual([
      'a',
      'b',
      'c'
    ])
  })

  it('trie type et mouvement sur la première valeur alphabétique', () => {
    const images = [entry('b', 1), entry('a', 1), entry('empty', 1)]
    const data = catalog({
      b: metadata({ types: ['Sculpture', 'Aquarelle'], movements: ['Baroque'] }),
      a: metadata({ types: ['Dessin'], movements: ['Cubisme', 'Abstraction'] }),
      empty: metadata()
    })

    expect(sortImages(images, data, 'type', null).map((image) => image.id)).toEqual([
      'b',
      'a',
      'empty'
    ])
    expect(
      sortImages(images, data, 'movement', null).map((image) => image.id)
    ).toEqual(['a', 'b', 'empty'])
  })

  it('suit les rangs aléatoires et relègue les œuvres sans rang', () => {
    const images = [entry('a', 1), entry('b', 2), entry('c', 3)]
    const ranks = new Map([
      ['a', 2],
      ['c', 0]
    ])

    expect(sortImages(images, new Map(), 'random', ranks).map((image) => image.id)).toEqual([
      'c',
      'a',
      'b'
    ])
  })

  it('départage les égalités par date, puis titre, puis identifiant', () => {
    const images = [entry('id-b', 10), entry('id-a', 10), entry('recent', 20)]
    const data = catalog({
      'id-b': metadata({ title: 'Même titre' }),
      'id-a': metadata({ title: 'Même titre' }),
      recent: metadata({ title: 'Même titre' })
    })

    expect(sortImages(images, data, 'artist', null).map((image) => image.id)).toEqual([
      'recent',
      'id-a',
      'id-b'
    ])
  })

  it('produit le même ordre à chaque appel et ne modifie pas la liste reçue', () => {
    const images = [entry('b', 10), entry('a', 10), entry('c', 10)]
    const data = catalog({
      a: metadata({ title: 'Bravo' }),
      b: metadata({ title: 'Alpha' }),
      c: metadata({ title: 'Bravo' })
    })

    const first = sortImages(images, data, 'title', null).map((image) => image.id)
    const second = sortImages(images, data, 'title', null).map((image) => image.id)

    expect(first).toEqual(second)
    expect(images.map((image) => image.id)).toEqual(['b', 'a', 'c'])
  })
})
