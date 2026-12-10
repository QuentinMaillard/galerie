import { describe, it, expect } from 'vitest'
import { buildHoverCaption } from '../src/renderer/src/grid/caption'
import type { ImageEntry } from '../src/shared/types'
import { metadata } from './helpers/metadata'

const image: ImageEntry = {
  id: 'salle/a.jpg',
  name: 'a.jpg',
  relativePath: 'salle/a.jpg',
  width: 100,
  height: 100,
  thumbUrl: 'thumb://salle/a.jpg',
  fullUrl: 'image://salle/a.jpg',
  addedAt: 0
}

describe('buildHoverCaption', () => {
  it('assemble le titre, l’artiste et l’année', () => {
    expect(
      buildHoverCaption(
        image,
        metadata({ title: 'La Nuit étoilée', artist: 'Van Gogh', year: '1889' })
      )
    ).toEqual({ title: 'La Nuit étoilée', details: 'Van Gogh, 1889' })
  })

  it('se rabat sur le nom du fichier sans titre', () => {
    expect(buildHoverCaption(image, metadata({ artist: 'Anonyme' }))).toEqual({
      title: 'a.jpg',
      details: 'Anonyme'
    })
  })

  it('ignore les champs vides plutôt que d’afficher des virgules', () => {
    expect(buildHoverCaption(image, metadata({ year: '1889' }))).toEqual({
      title: 'a.jpg',
      details: '1889'
    })
    expect(buildHoverCaption(image, metadata())).toEqual({ title: 'a.jpg', details: '' })
  })

  it('traite les champs faits uniquement d’espaces comme vides', () => {
    expect(
      buildHoverCaption(
        image,
        metadata({ title: '   ', artist: '  ', year: '  ' })
      )
    ).toEqual({ title: 'a.jpg', details: '' })
  })

  it('supporte l’absence de métadonnées', () => {
    expect(buildHoverCaption(image)).toEqual({ title: 'a.jpg', details: '' })
  })
})
