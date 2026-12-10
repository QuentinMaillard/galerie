import type { ImageMetadata } from '../../src/shared/types'

// Métadonnées vides : chaque test ne surcharge que les champs qu'il observe.
export function metadata(overrides: Partial<ImageMetadata> = {}): ImageMetadata {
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
