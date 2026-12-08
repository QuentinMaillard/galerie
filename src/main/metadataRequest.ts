import type { ImageMetadata } from '../shared/types'
import { resolveImage } from './imageRequest'
import type { ImageRequestDeps } from './imageRequest'

export interface MetadataRequestDeps extends ImageRequestDeps {
  read: (file: string) => Promise<ImageMetadata>
}

// Délègue la lecture après validation. Extrait du handler IPC pour que ces
// refus soient testables sans Electron.
export async function readMetadataFor(
  id: unknown,
  deps: MetadataRequestDeps
): Promise<ImageMetadata> {
  return deps.read(resolveImage(id, deps).source)
}
