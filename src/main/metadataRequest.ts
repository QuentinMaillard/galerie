import type { ImageMetadata } from '../shared/types'

export interface MetadataRequestDeps {
  isValidId: (id: string) => boolean
  sourcePath: (id: string) => string | undefined
  read: (file: string) => Promise<ImageMetadata>
}

const INVALID_ID = 'Identifiant d’image invalide'
const UNKNOWN_IMAGE = 'Image inconnue dans le dossier courant'

// Valide l'identifiant, résout le fichier et délègue la lecture. Extrait du
// handler IPC pour que ces refus soient testables sans Electron.
export async function readMetadataFor(
  id: unknown,
  deps: MetadataRequestDeps
): Promise<ImageMetadata> {
  if (typeof id !== 'string' || !deps.isValidId(id)) {
    throw new Error(INVALID_ID)
  }
  const source = deps.sourcePath(id)
  if (!source) {
    throw new Error(UNKNOWN_IMAGE)
  }
  return deps.read(source)
}
