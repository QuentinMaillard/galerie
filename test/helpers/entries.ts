import type { ImageEntry, ImageMetadata } from '../../src/shared/types'

// Fixture minimale partagée : une œuvre de galerie sans métadonnées, dont on
// ne surcharge que ce que le test observe.
export function entry(id: string, overrides: Partial<ImageEntry> = {}): ImageEntry {
  return {
    id,
    name: `${id}.jpg`,
    relativePath: `${id}.jpg`,
    width: 100,
    height: 100,
    thumbUrl: `thumb://${id}`,
    fullUrl: `image://${id}`,
    addedAt: 1,
    ...overrides
  }
}

export function catalog(
  entries: Record<string, ImageMetadata>
): Map<string, ImageMetadata> {
  return new Map(Object.entries(entries))
}
