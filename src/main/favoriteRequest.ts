import { resolveImage } from './imageRequest'
import type { ImageRequestDeps } from './imageRequest'

export interface FavoriteRequestDeps extends ImageRequestDeps {
  write: (file: string, favorite: boolean) => Promise<void>
}

export interface FavoriteWrite {
  id: string
  favorite: boolean
}

const INVALID_FAVORITE = 'Valeur de favori invalide'

// Valide la demande, résout le fichier et délègue l'écriture. La bascule n'est
// acceptée que sous forme booléenne : le renderer ne dicte jamais une valeur
// arbitraire au fichier.
export async function setFavoriteFor(
  id: unknown,
  favorite: unknown,
  deps: FavoriteRequestDeps
): Promise<FavoriteWrite> {
  const image = resolveImage(id, deps)
  if (typeof favorite !== 'boolean') {
    throw new Error(INVALID_FAVORITE)
  }
  await deps.write(image.source, favorite)
  return { id: image.id, favorite }
}
