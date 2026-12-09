import { describe, it, expect } from 'vitest'
import type { ImageEntry, ImageMetadata } from '../src/shared/types'
import {
  matchesQuery,
  tokenizeQuery,
  visibleTitle
} from '../src/renderer/src/library/search'

function entry(id: string, name = `${id}.jpg`): ImageEntry {
  return {
    id,
    name,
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

describe('tokenizeQuery', () => {
  it('normalise, découpe sur les espaces et jette les vides', () => {
    expect(tokenizeQuery('  Été   VAN\u00a0Gogh ')).toEqual(['ete', 'van', 'gogh'])
  })

  it('renvoie une liste vide pour une requête vide', () => {
    expect(tokenizeQuery('   ')).toEqual([])
  })
})

describe('visibleTitle', () => {
  it('préfère le titre quand il existe', () => {
    expect(visibleTitle(entry('a'), metadata({ title: '  Nuit étoilée ' }))).toBe(
      'Nuit étoilée'
    )
  })

  it('retombe sur le nom du fichier sans extension', () => {
    expect(visibleTitle(entry('a', 'Sans titre'))).toBe('Sans titre')
    expect(visibleTitle(entry('a'), metadata({ title: '   ' }))).toBe('a.jpg')
  })
})

describe('matchesQuery', () => {
  const starry = entry('starry')
  const starryMetadata = metadata({
    title: 'La Nuit étoilée',
    artist: 'Vincent van Gogh',
    collection: '',
    types: ['Peinture'],
    movements: ['Post-impressionnisme'],
    tags: ['ciel', 'nuit']
  })

  it('accepte tout quand la requête est vide', () => {
    expect(matchesQuery(starry, starryMetadata, [])).toBe(true)
  })

  it('exige tous les termes, mais peut les trouver dans des champs différents', () => {
    expect(matchesQuery(starry, starryMetadata, ['nuit', 'gogh'])).toBe(true)
    expect(matchesQuery(starry, starryMetadata, ['nuit', 'monet'])).toBe(false)
  })

  it('ignore la casse et les accents', () => {
    expect(matchesQuery(starry, starryMetadata, tokenizeQuery('etoilee'))).toBe(true)
    expect(matchesQuery(starry, starryMetadata, tokenizeQuery('NUIT'))).toBe(true)
    expect(
      matchesQuery(entry('summer'), metadata({ title: 'Été' }), tokenizeQuery('ete'))
    ).toBe(true)
  })

  it('cherche par sous-chaîne', () => {
    expect(matchesQuery(starry, starryMetadata, ['impres'])).toBe(true)
    expect(matchesQuery(starry, starryMetadata, ['tag: ciel'])).toBe(false)
    expect(matchesQuery(starry, starryMetadata, ['ciel'])).toBe(true)
  })

  it('retombe sur le nom du fichier sans métadonnées', () => {
    expect(matchesQuery(entry('x', 'Vague'), undefined, ['vague'])).toBe(true)
    expect(matchesQuery(entry('x', 'Vague'), undefined, ['artiste'])).toBe(false)
  })

  it('utilise le nom du fichier quand le titre est vide', () => {
    expect(matchesQuery(entry('x', 'Sans titre'), metadata(), ['sans'])).toBe(true)
  })
})
