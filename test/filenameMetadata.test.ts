import { describe, it, expect } from 'vitest'
import { metadataFromFilename } from '../src/main/filenameMetadata'

describe('metadataFromFilename', () => {
  it('sépare l’artiste, le titre et l’année, et change les tirets du 6 en espaces', () => {
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise_1872')).toEqual({
      artist: 'Claude Monet',
      title: 'Impression Sunrise',
      year: '1872'
    })
  })

  it('accepte un artiste en plusieurs segments', () => {
    expect(
      metadataFromFilename('Maurits_Cornelis_Escher_Relativity-Lattice_1953')
    ).toEqual({
      artist: 'Maurits Cornelis Escher',
      title: 'Relativity Lattice',
      year: '1953'
    })
  })

  it('conserve les tirets du 6 dans les segments d’artiste', () => {
    expect(metadataFromFilename('Jean-Paul_Sartre_Les-Mots_1964')).toEqual({
      artist: 'Jean-Paul Sartre',
      title: 'Les Mots',
      year: '1964'
    })
  })

  it('accepte un titre sans année', () => {
    expect(metadataFromFilename('Derek_Fordjour_Half-Mast')).toEqual({
      artist: 'Derek Fordjour',
      title: 'Half Mast'
    })
  })

  it('ignore un nom sans artiste et titre séparés', () => {
    expect(metadataFromFilename('Half-Mast')).toBeNull()
    expect(metadataFromFilename('1953')).toBeNull()
    expect(metadataFromFilename('')).toBeNull()
  })

  it('refuse un suffixe numérique qui n’est pas une année', () => {
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise_72')).toBeNull()
  })

  it('tolère les segments vides', () => {
    expect(metadataFromFilename('Claude__Monet__Impression-Sunrise_1872')).toEqual({
      artist: 'Claude Monet',
      title: 'Impression Sunrise',
      year: '1872'
    })
  })
})
