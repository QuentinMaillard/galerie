import type { ImageEntry, ImageMetadata } from '../../../shared/types'
import { normalizeText } from './normalize'

// Pour une œuvre sans titre, le nom du fichier sans extension tient lieu de
// titre : c'est déjà ce que le panneau et la timeline affichent. `ImageEntry.name`
// est ce nom, sans extension.
export function visibleTitle(image: ImageEntry, metadata?: ImageMetadata): string {
  const title = metadata?.title.trim()
  return title ? title : image.name
}

// Les valeurs des champs custom vivent dans des tags préfixés : les inclure ici
// doublerait les filtres de champs et les rendrait trouvables comme des tags
// libres. Seuls titre, artiste et mots-clés entrent dans la recherche.
function searchableFields(image: ImageEntry, metadata?: ImageMetadata): string[] {
  if (!metadata) {
    return [image.name]
  }
  return [visibleTitle(image, metadata), metadata.artist, ...metadata.tags]
}

// Les termes viennent de `tokenizeQuery` : déjà normalisés et non vides.
// ET entre termes, OU entre champs, par sous-chaîne.
export function matchesQuery(
  image: ImageEntry,
  metadata: ImageMetadata | undefined,
  terms: readonly string[]
): boolean {
  if (terms.length === 0) {
    return true
  }
  const fields = searchableFields(image, metadata).map(normalizeText)
  return terms.every((term) => fields.some((field) => field.includes(term)))
}

export function tokenizeQuery(query: string): string[] {
  return normalizeText(query).split(' ').filter(Boolean)
}
