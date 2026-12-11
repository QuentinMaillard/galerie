import type { ImageMetadata, MetadataChanges } from '../../../shared/types'

export type BulkAction =
  | { kind: 'tag-add'; value: string }
  | { kind: 'tag-remove'; value: string }
  | { kind: 'artist'; value: string }
  | { kind: 'type-add'; value: string }
  | { kind: 'movement-add'; value: string }
  | { kind: 'favorite'; favorite: boolean }

function normalize(value: string): string {
  return value.trim()
}

function sameValue(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase()
}

function contains(values: readonly string[], value: string): boolean {
  return values.some((candidate) => sameValue(candidate, value))
}

// Une action de masse ne touche qu'un champ, et seulement s'il change : une
// œuvre déjà conforme n'a pas à être réécrite.
export function bulkChanges(
  metadata: ImageMetadata,
  action: BulkAction
): MetadataChanges | null {
  // Le favori s'écrit par le canal dédié (`XMP-xmp:Marked`), pas par les
  // métadonnées d'édition : cette fonction n'a donc rien à changer pour lui.
  if (action.kind === 'favorite') {
    return null
  }
  const value = normalize(action.value)
  if (!value) {
    return null
  }

  switch (action.kind) {
    case 'tag-add':
      return contains(metadata.tags, value) ? null : { tags: [...metadata.tags, value] }
    case 'tag-remove':
      return contains(metadata.tags, value)
        ? { tags: metadata.tags.filter((tag) => !sameValue(tag, value)) }
        : null
    case 'artist':
      return metadata.artist.trim() === value ? null : { artist: value }
    case 'type-add':
      return contains(metadata.fields['type'] ?? [], value)
        ? null
        : { fields: { type: [...(metadata.fields['type'] ?? []), value] } }
    case 'movement-add':
      return contains(metadata.fields['mouvement'] ?? [], value)
        ? null
        : { fields: { mouvement: [...(metadata.fields['mouvement'] ?? []), value] } }
  }
}
