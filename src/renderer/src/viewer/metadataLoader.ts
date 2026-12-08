import type { ImageMetadata } from '../../../shared/types'

// Résout la lecture d'une œuvre, sauf si une navigation l'a rendue périmée
// entre-temps. Le test de péremption est injecté : la règle de course se vérifie
// sans composant ni Electron.
export async function loadCurrentMetadata(
  read: (id: string) => Promise<ImageMetadata>,
  id: string,
  isStale: () => boolean
): Promise<ImageMetadata | null> {
  try {
    const metadata = await read(id)
    return isStale() ? null : metadata
  } catch (error) {
    if (isStale()) {
      return null
    }
    throw error
  }
}
