import { describe, it, expect } from 'vitest'
import { entry } from './helpers/entries'
import { metadata } from './helpers/metadata'
import {
  matchesQuery,
  tokenizeQuery,
  visibleTitle
} from '../src/renderer/src/library/search'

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
    expect(visibleTitle(entry('a', { name: 'Sans titre' }))).toBe('Sans titre')
    expect(visibleTitle(entry('a'), metadata({ title: '   ' }))).toBe('a.jpg')
  })
})

describe('matchesQuery', () => {
  const starry = entry('starry')
  const starryMetadata = metadata({
    title: 'La Nuit étoilée',
    artist: 'Vincent van Gogh',
    fields: { type: ['Peinture'], mouvement: ['Post-impressionnisme'] },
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
    // Les valeurs de champs préfixés ne sont pas des tags libres : elles
    // restent accessibles par les filtres de champs, pas par la recherche.
    expect(matchesQuery(starry, starryMetadata, ['impres'])).toBe(false)
    expect(matchesQuery(starry, starryMetadata, ['tag: ciel'])).toBe(false)
    expect(matchesQuery(starry, starryMetadata, ['cie'])).toBe(true)
    expect(matchesQuery(starry, starryMetadata, ['ciel'])).toBe(true)
  })

  it('retombe sur le nom du fichier sans métadonnées', () => {
    expect(matchesQuery(entry('x', { name: 'Vague' }), undefined, ['vague'])).toBe(true)
    expect(matchesQuery(entry('x', { name: 'Vague' }), undefined, ['artiste'])).toBe(false)
  })

  it('utilise le nom du fichier quand le titre est vide', () => {
    expect(matchesQuery(entry('x', { name: 'Sans titre' }), metadata(), ['sans'])).toBe(true)
  })
})
