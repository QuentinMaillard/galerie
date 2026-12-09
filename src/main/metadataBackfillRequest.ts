import type { ImageMetadata, MetadataChanges } from '../shared/types'
import { backfillFilenameMetadata } from './filenameBackfill'
import { resolveImage, type ImageRequestDeps } from './imageRequest'

export interface MetadataBackfillDeps extends ImageRequestDeps {
  read: (file: string) => Promise<ImageMetadata>
  write: (file: string, changes: MetadataChanges) => Promise<ImageMetadata>
}

export interface BackfilledMetadata {
  id: string
  metadata: ImageMetadata
  writeError?: unknown
}

export async function backfillMetadataFor(
  id: unknown,
  deps: MetadataBackfillDeps
): Promise<BackfilledMetadata> {
  const resolved = resolveImage(id, deps)
  const current = await deps.read(resolved.source)
  try {
    const metadata = await backfillFilenameMetadata(resolved.source, current, deps.write)
    return { id: resolved.id, metadata }
  } catch (writeError) {
    // Le remplissage est un confort : un fichier en lecture seule doit rester
    // lisible et contemplable, même si l'écriture échoue.
    return { id: resolved.id, metadata: current, writeError }
  }
}
