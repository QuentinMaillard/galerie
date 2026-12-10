import { describe, expect, it } from 'vitest'
import { rekeyEntry, rekeyIdCollections, rekeyRanks } from '../src/renderer/src/library/rekey'
import type { ImageEntry, ImageMetadata } from '../src/shared/types'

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

function entry(overrides: Partial<ImageEntry> = {}): ImageEntry {
  return {
    id: 'ancien',
    name: 'ancien',
    relativePath: 'salle/ancien.jpg',
    width: 800,
    height: 600,
    thumbUrl: 'thumb://ancien',
    fullUrl: 'image://ancien',
    addedAt: 42,
    ...overrides
  }
}

describe('rekeyEntry', () => {
  it('suit le nouveau nom en gardant dossier, extension et dimensions', () => {
    expect(rekeyEntry(entry(), 'nouveau', 'Claude-Monet_Impression')).toEqual({
      ...entry(),
      id: 'nouveau',
      name: 'Claude-Monet_Impression',
      relativePath: 'salle/Claude-Monet_Impression.jpg',
      thumbUrl: 'thumb://nouveau',
      fullUrl: 'image://nouveau'
    })
  })

  it('gère un fichier à la racine du coffre', () => {
    const rekeyed = rekeyEntry(entry({ relativePath: 'ancien.png' }), 'nouveau', 'neuf')
    expect(rekeyed.relativePath).toBe('neuf.png')
  })
})

describe('rekeyIdCollections', () => {
  it('déplace les entrées indexées par l’identifiant', () => {
    const metadata = new Map([['ancien', empty]])
    const favorites = new Set(['ancien', 'autre'])
    const persisted = new Set(['ancien'])
    const selectedIds = new Set(['ancien'])

    rekeyIdCollections('ancien', 'nouveau', {
      metadata,
      favorites,
      persisted,
      selectedIds
    })

    expect(metadata.get('nouveau')).toBe(empty)
    expect(favorites.has('nouveau')).toBe(true)
    expect(favorites.has('ancien')).toBe(false)
    expect(persisted.has('nouveau')).toBe(true)
    expect(selectedIds.has('nouveau')).toBe(true)
  })

  it('n’insère rien pour un identifiant absent', () => {
    const metadata = new Map<string, ImageMetadata>()
    const favorites = new Set<string>()

    rekeyIdCollections('inconnu', 'nouveau', {
      metadata,
      favorites,
      persisted: new Set(),
      selectedIds: new Set()
    })

    expect(metadata.size).toBe(0)
    expect(favorites.size).toBe(0)
  })
})

describe('rekeyRanks', () => {
  it('rend une copie avec la clé renommée', () => {
    const ranks = new Map([
      ['ancien', 1],
      ['autre', 2]
    ])

    const rekeyed = rekeyRanks(ranks, 'ancien', 'nouveau')

    expect(rekeyed?.get('nouveau')).toBe(1)
    expect(rekeyed?.get('autre')).toBe(2)
    expect(ranks.has('ancien')).toBe(true)
    expect(ranks.get('ancien')).toBe(1)
  })

  it('rend la même valeur quand le rang ou le tirage manque', () => {
    expect(rekeyRanks(null, 'ancien', 'nouveau')).toBeNull()
    const ranks = new Map([['autre', 2]])
    expect(rekeyRanks(ranks, 'ancien', 'nouveau')).toBe(ranks)
  })
})
