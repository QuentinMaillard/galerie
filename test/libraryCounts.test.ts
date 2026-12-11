import { describe, it, expect } from 'vitest'
import { catalog, entry } from './helpers/entries'
import { metadata } from './helpers/metadata'
import { countVocabulary } from '../src/renderer/src/library/counts'

describe('countVocabulary', () => {
  it('compte chaque valeur sur la collection entière', () => {
    const images = [entry('a'), entry('b'), entry('c')]
    const counts = countVocabulary(
      images,
      catalog({
        a: metadata({ artist: 'Monet', fields: { type: ['Peinture'] }, tags: ['nuit', 'ciel'] }),
        b: metadata({ artist: 'Monet', fields: { type: ['Peinture'] }, tags: ['nuit'] }),
        c: metadata({ artist: 'Van Gogh', fields: { type: ['Dessin'] }, tags: ['ciel'] })
      })
    )

    expect(counts.artists).toEqual([
      { value: 'Monet', count: 2 },
      { value: 'Van Gogh', count: 1 }
    ])
    expect(counts.types).toEqual([
      { value: 'Dessin', count: 1 },
      { value: 'Peinture', count: 2 }
    ])
    expect(counts.tags).toEqual([
      { value: 'ciel', count: 2 },
      { value: 'nuit', count: 2 }
    ])
  })

  it('compte une œuvre sous chacun de ses types, mouvements et tags', () => {
    const counts = countVocabulary(
      [entry('a')],
      catalog({
        a: metadata({
          fields: { type: ['Peinture', 'Huile'], mouvement: ['Impressionnisme', 'Pointillisme'] },
          tags: ['mer', 'lumière']
        })
      })
    )

    expect(counts.types.map((option) => option.value)).toEqual(['Huile', 'Peinture'])
    expect(counts.movements.map((option) => option.value)).toEqual([
      'Impressionnisme',
      'Pointillisme'
    ])
    expect(counts.tags.map((option) => option.value)).toEqual(['lumière', 'mer'])
  })

  it('fusionne les orthographes qui ne diffèrent que par la casse ou les accents', () => {
    const counts = countVocabulary(
      [entry('a'), entry('b'), entry('c')],
      catalog({
        a: metadata({ tags: ['Été'] }),
        b: metadata({ tags: ['ete'] }),
        c: metadata({ tags: ['ETE'] })
      })
    )

    expect(counts.tags).toEqual([{ value: 'Été', count: 3 }])
  })

  it('ne compte qu’une fois une valeur répétée dans la même œuvre', () => {
    const counts = countVocabulary(
      [entry('a')],
      catalog({ a: metadata({ tags: ['nuit', 'Nuit', 'nuit'] }) })
    )

    expect(counts.tags).toEqual([{ value: 'nuit', count: 1 }])
  })

  it('exclut les valeurs vides et les œuvres sans métadonnées', () => {
    const counts = countVocabulary(
      [entry('a'), entry('b')],
      catalog({
        a: metadata({ artist: '  ', fields: { type: [''] }, tags: ['   ', 'nuit'] })
      })
    )

    expect(counts.artists).toEqual([])
    expect(counts.types).toEqual([])
    expect(counts.tags).toEqual([{ value: 'nuit', count: 1 }])
  })

  it('trie les options alphabétiquement, insensiblement aux accents', () => {
    const counts = countVocabulary(
      [entry('a')],
      catalog({ a: metadata({ tags: ['zébre', 'Écarlate', 'abricot'] }) })
    )

    expect(counts.tags.map((option) => option.value)).toEqual([
      'abricot',
      'Écarlate',
      'zébre'
    ])
  })

  it('renvoie des listes vides pour une collection vide', () => {
    expect(countVocabulary([], new Map())).toEqual({
      artists: [],
      types: [],
      movements: [],
      tags: []
    })
  })
})
