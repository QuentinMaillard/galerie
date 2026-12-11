import { describe, it, expect } from 'vitest'
import { entry } from './helpers/entries'
import { metadata } from './helpers/metadata'
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  matchesFilters,
  visibleFilters,
  type Filters
} from '../src/renderer/src/library/filters'
import { defaultFieldSchema } from '../src/shared/fields'

function filters(overrides: Partial<Filters> = {}): Filters {
  return { ...EMPTY_FILTERS, ...overrides }
}

describe('hasActiveFilters', () => {
  it('reconnaît une catégorie active', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false)
    expect(hasActiveFilters(filters({ artist: 'Monet' }))).toBe(true)
    expect(hasActiveFilters(filters({ types: ['Peinture'] }))).toBe(true)
    expect(hasActiveFilters(filters({ movements: ['Impressionnisme'] }))).toBe(true)
    expect(hasActiveFilters(filters({ tags: ['nuit'] }))).toBe(true)
    expect(hasActiveFilters(filters({ folder: 'Impressionnisme' }))).toBe(true)
    expect(hasActiveFilters(filters({ favoritesOnly: true }))).toBe(true)
  })
})

describe('matchesFilters', () => {
  const image = entry('starry')
  const data = metadata({
    artist: 'Vincent van Gogh',
    fields: { type: ['Peinture', 'Huile'], mouvement: ['Post-impressionnisme'] },
    tags: ['ciel', 'nuit']
  })
  const noFavorites = new Set<string>()

  it('accepte tout quand aucune catégorie n’est active', () => {
    expect(matchesFilters(image, data, EMPTY_FILTERS, noFavorites)).toBe(true)
  })

  it('combine les catégories en ET', () => {
    expect(
      matchesFilters(
        image,
        data,
        filters({ artist: 'Vincent van Gogh', tags: ['nuit'], movements: ['Post-impressionnisme'] }),
        noFavorites
      )
    ).toBe(true)
    expect(
      matchesFilters(
        image,
        data,
        filters({ artist: 'Claude Monet', tags: ['nuit'] }),
        noFavorites
      )
    ).toBe(false)
  })

  it('applique un OU à l’intérieur d’une catégorie', () => {
    expect(matchesFilters(image, data, filters({ tags: ['mer', 'nuit'] }), noFavorites)).toBe(
      true
    )
    expect(matchesFilters(image, data, filters({ tags: ['mer', 'forêt'] }), noFavorites)).toBe(
      false
    )
    expect(
      matchesFilters(image, data, filters({ types: ['Aquarelle', 'Huile'] }), noFavorites)
    ).toBe(true)
  })

  it('ignore la casse et les accents', () => {
    expect(
      matchesFilters(image, data, filters({ artist: 'VINCENT VAN GOGH' }), noFavorites)
    ).toBe(true)
    expect(
      matchesFilters(image, data, filters({ tags: ['CIEL'] }), noFavorites)
    ).toBe(true)
  })

  it('filtre sur le dossier et ses descendants, sans métadonnées', () => {
    const nested = { ...image, relativePath: 'Impressionnisme/Monet/starry.jpg' }
    expect(
      matchesFilters(nested, undefined, filters({ folder: 'Impressionnisme' }), noFavorites)
    ).toBe(true)
    expect(
      matchesFilters(nested, data, filters({ folder: 'Impressionnisme/Monet' }), noFavorites)
    ).toBe(true)
    expect(
      matchesFilters(nested, data, filters({ folder: 'Impressionnisme/Renoir' }), noFavorites)
    ).toBe(false)
    expect(
      matchesFilters(image, undefined, filters({ folder: 'Impressionnisme' }), noFavorites)
    ).toBe(false)
  })

  it('filtre sur les favoris fournis par F3, pas sur la métadonnée', () => {
    const favorites = new Set(['starry'])
    expect(matchesFilters(image, data, filters({ favoritesOnly: true }), favorites)).toBe(
      true
    )
    expect(matchesFilters(image, data, filters({ favoritesOnly: true }), noFavorites)).toBe(
      false
    )
  })

  it('refuse une œuvre sans métadonnées dès qu’une catégorie est active', () => {
    expect(matchesFilters(image, undefined, EMPTY_FILTERS, noFavorites)).toBe(true)
    expect(
      matchesFilters(image, undefined, filters({ tags: ['nuit'] }), noFavorites)
    ).toBe(false)
    expect(
      matchesFilters(image, undefined, filters({ artist: 'Monet' }), noFavorites)
    ).toBe(false)
  })

  it('refuse une valeur inconnue', () => {
    expect(
      matchesFilters(image, data, filters({ movements: ['Cubisme'] }), noFavorites)
    ).toBe(false)
  })
})

describe('visibleFilters', () => {
  it('propose tous les menus pour le schéma par défaut', () => {
    expect(visibleFilters(defaultFieldSchema())).toEqual({
      artist: true,
      types: true,
      movements: true,
      favorites: true
    })
  })

  it('retire le menu d’un champ masqué', () => {
    const schema = defaultFieldSchema()
    schema.conventional.artist.hidden = true
    schema.custom[2].hidden = true

    expect(visibleFilters(schema)).toMatchObject({ artist: false, types: false })
  })

  it('retire le menu d’un champ supprimé', () => {
    const schema = defaultFieldSchema()
    schema.custom = schema.custom.filter((field) => field.slug !== 'mouvement')

    expect(visibleFilters(schema).movements).toBe(false)
  })

  it('retire le bouton favoris quand le champ Favori est masqué', () => {
    const schema = defaultFieldSchema()
    schema.conventional.favorite.hidden = true

    expect(visibleFilters(schema).favorites).toBe(false)
  })
})
