export interface ImageRequestDeps {
  isValidId: (id: string) => boolean
  sourcePath: (id: string) => string | undefined
}

const INVALID_ID = 'Identifiant d’image invalide'
const UNKNOWN_IMAGE = 'Image inconnue dans le dossier courant'

export interface ResolvedImage {
  id: string
  source: string
}

// Valide l'identifiant et résout le fichier. Extrait du handler IPC pour que
// ces refus soient testables sans Electron, et partagé par toute opération
// adressée à une œuvre (lecture, écriture).
export function resolveImage(id: unknown, deps: ImageRequestDeps): ResolvedImage {
  if (typeof id !== 'string' || !deps.isValidId(id)) {
    throw new Error(INVALID_ID)
  }
  const source = deps.sourcePath(id)
  if (!source) {
    throw new Error(UNKNOWN_IMAGE)
  }
  return { id, source }
}
