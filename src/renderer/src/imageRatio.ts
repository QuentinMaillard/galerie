import type { ImageEntry } from '../../shared/types'

export function imageRatio(image: Pick<ImageEntry, 'width' | 'height'>): string | undefined {
  return image.width > 0 && image.height > 0
    ? `${image.width} / ${image.height}`
    : undefined
}
