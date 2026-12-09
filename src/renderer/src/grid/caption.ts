import type { ImageEntry, ImageMetadata } from '../../../shared/types'

// Légende de survol : le titre du fichier sert de repli tant que les
// métadonnées ne sont pas lues, comme dans la visionneuse.
export interface HoverCaption {
  title: string
  details: string
}

export function buildHoverCaption(
  image: ImageEntry,
  metadata?: ImageMetadata
): HoverCaption {
  const title = metadata?.title.trim() || image.name
  const details = [metadata?.artist.trim(), metadata?.year.trim()]
    .filter((part): part is string => Boolean(part))
    .join(', ')

  return { title, details }
}
