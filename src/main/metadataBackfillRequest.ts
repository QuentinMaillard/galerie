import type { ImageMetadata, MetadataChanges } from '../shared/types'
import { backfillFilenameMetadata } from './filenameBackfill'
import { resolveImage, type ImageRequestDeps } from './imageRequest'

export interface MetadataBackfillDeps extends ImageRequestDeps {
  read: (file: string) => Promise<ImageMetadata>
  write: (file: string, changes: MetadataChanges) => Promise<ImageMetadata>
  // Opération atomique qui relit, complète et écrit dans la même file. Fournie,
  // elle remplace le couple lecture/écriture pour ne pas écraser une édition
  // concurrente. Absente, le chemin historique reste utilisé (tests, appels
  // simples).
  backfill?: (file: string) => Promise<{ metadata: ImageMetadata; wrote: boolean }>
}

export interface BackfilledMetadata {
  id: string
  // Chemin résolu avant la lecture : il reste la cible, même si le coffre
  // change pendant l'opération.
  source: string
  metadata: ImageMetadata
  writeError?: unknown
  wrote?: boolean
}

export async function backfillMetadataFor(
  id: unknown,
  deps: MetadataBackfillDeps
): Promise<BackfilledMetadata> {
  const resolved = resolveImage(id, deps)
  if (deps.backfill) {
    try {
      const { metadata, wrote } = await deps.backfill(resolved.source)
      return { id: resolved.id, source: resolved.source, metadata, wrote }
    } catch (writeError) {
      // Le remplissage est un confort : un fichier en lecture seule doit rester
      // lisible et contemplable, même si l'écriture échoue. On relit l'état
      // intact ; si même la lecture échoue, l'erreur d'écriture reste la cause.
      try {
        const metadata = await deps.read(resolved.source)
        return {
          id: resolved.id,
          source: resolved.source,
          metadata,
          writeError,
          wrote: false
        }
      } catch {
        throw writeError
      }
    }
  }
  const current = await deps.read(resolved.source)
  try {
    const metadata = await backfillFilenameMetadata(resolved.source, current, deps.write)
    return { id: resolved.id, source: resolved.source, metadata }
  } catch (writeError) {
    // Le remplissage est un confort : un fichier en lecture seule doit rester
    // lisible et contemplable, même si l'écriture échoue.
    return {
      id: resolved.id,
      source: resolved.source,
      metadata: current,
      writeError
    }
  }
}
