import { describe, expect, it } from 'vitest'
import { bulkChanges } from '../src/renderer/src/library/bulkEdit'
import type { ImageMetadata } from '../src/shared/types'

const metadata: ImageMetadata = {
  title: 'Nuit étoilée',
  artist: 'Van Gogh',
  year: '1889',
  tags: ['nuit', 'ciel'],
  favorite: false,
  comment: '',
  fields: { type: ['Peinture'], mouvement: ['Post-impressionnisme'] }
}

describe('bulkChanges', () => {
  it('ajoute un tag sans doublon, insensible à la casse', () => {
    expect(bulkChanges(metadata, { kind: 'tag-add', value: 'Nuit' })).toBeNull()
    expect(bulkChanges(metadata, { kind: 'tag-add', value: ' étoiles ' })).toEqual({
      tags: ['nuit', 'ciel', 'étoiles']
    })
  })

  it('retire un tag et ne touche à rien s’il est absent', () => {
    expect(bulkChanges(metadata, { kind: 'tag-remove', value: 'CIEL' })).toEqual({
      tags: ['nuit']
    })
    expect(bulkChanges(metadata, { kind: 'tag-remove', value: 'absent' })).toBeNull()
  })

  it('remplace l’artiste seulement s’il change', () => {
    expect(bulkChanges(metadata, { kind: 'artist', value: 'Van Gogh' })).toBeNull()
    expect(bulkChanges(metadata, { kind: 'artist', value: 'Gogh, Vincent' })).toEqual({
      artist: 'Gogh, Vincent'
    })
  })

  it('ajoute un type ou un mouvement sans doublon', () => {
    expect(bulkChanges(metadata, { kind: 'type-add', value: 'PEINTURE' })).toBeNull()
    expect(bulkChanges(metadata, { kind: 'type-add', value: 'Dessin' })).toEqual({
      fields: { type: ['Peinture', 'Dessin'] }
    })
    expect(
      bulkChanges(metadata, { kind: 'movement-add', value: 'Post-impressionnisme' })
    ).toBeNull()
    expect(bulkChanges(metadata, { kind: 'movement-add', value: 'Symbolisme' })).toEqual({
      fields: { mouvement: ['Post-impressionnisme', 'Symbolisme'] }
    })
  })

  it('ignore une valeur vide', () => {
    expect(bulkChanges(metadata, { kind: 'tag-add', value: '   ' })).toBeNull()
    expect(bulkChanges(metadata, { kind: 'artist', value: '' })).toBeNull()
  })

  it('ne touche pas aux métadonnées pour un favori', () => {
    expect(bulkChanges(metadata, { kind: 'favorite', favorite: true })).toBeNull()
  })
})
