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

  it('refuse un nom de copie qui rendrait l’artiste et le titre faux', () => {
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise_1872 (1)')).toBeNull()
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise (2)')).toBeNull()
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise_1872 copie')).toBeNull()
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise_1872 copy')).toBeNull()
  })

  it('refuse un suffixe de copie sur n’importe quel segment, même collé par `_`', () => {
    expect(metadataFromFilename('Artiste_Titre_1872_copie')).toBeNull()
    expect(metadataFromFilename('Artiste_Titre_1872_copy')).toBeNull()
    expect(metadataFromFilename('Artiste_Titre_(1)')).toBeNull()
    expect(metadataFromFilename('Artiste_Titre copie_1872')).toBeNull()
    expect(metadataFromFilename('Artiste_(3)_Titre_1872')).toBeNull()
  })

  it('refuse un segment final qui commence par quatre chiffres sans être une année', () => {
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise_1872a')).toBeNull()
    expect(metadataFromFilename('Claude_Monet_Impression-Sunrise_18720')).toBeNull()
  })

  it('tolère les segments vides', () => {
    expect(metadataFromFilename('Claude__Monet__Impression-Sunrise_1872')).toEqual({
      artist: 'Claude Monet',
      title: 'Impression Sunrise',
      year: '1872'
    })
  })
})
