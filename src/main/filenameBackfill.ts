import { basename, extname } from 'node:path'
import type { ImageMetadata, MetadataChanges } from '../shared/types'
import { metadataFromFilename } from './filenameMetadata'

// Ne remplit que les champs absents : une métadonnée déjà écrite, même par un
// autre logiciel, gagne toujours sur le nom de fichier.
export function missingFilenameFields(
  file: string,
  current: ImageMetadata
): MetadataChanges | null {
  const derived = metadataFromFilename(basename(file, extname(file)))
  if (!derived) {
    return null
  }

  const changes: MetadataChanges = {}
  if (!current.title) {
    changes.title = derived.title
  }
  if (!current.artist) {
    changes.artist = derived.artist
  }
  if (!current.year && derived.year) {
    changes.year = derived.year
  }

  return Object.keys(changes).length > 0 ? changes : null
}

export async function backfillFilenameMetadata(
  file: string,
  current: ImageMetadata,
  write: (file: string, changes: MetadataChanges) => Promise<ImageMetadata>
): Promise<ImageMetadata> {
  const changes = missingFilenameFields(file, current)
  if (!changes) {
    return current
  }

  // L'écrivain relit le fichier : on rend son état, pas une fusion locale qui
  // pourrait diverger d'une normalisation d'exiftool.
  return write(file, changes)
}
