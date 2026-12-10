import type { ImageEntry, ImageMetadata } from '../../../shared/types'

// Un renommage change l'identifiant dérivé du chemin : la grille, la
// visionneuse et tout ce qui est indexé par cet identifiant suivent la même
// œuvre.

// Le nom seul change : le dossier et l'extension du chemin restent ceux du
// fichier renommé.
export function rekeyEntry(entry: ImageEntry, id: string, name: string): ImageEntry {
  const slash = entry.relativePath.lastIndexOf('/')
  const dot = entry.relativePath.lastIndexOf('.')
  const directory = slash >= 0 ? entry.relativePath.slice(0, slash + 1) : ''
  const extension = dot > slash ? entry.relativePath.slice(dot) : ''
  return {
    ...entry,
    id,
    name,
    relativePath: `${directory}${name}${extension}`,
    thumbUrl: `thumb://${id}`,
    fullUrl: `image://${id}`
  }
}

export interface RekeyCollections {
  metadata: Map<string, ImageMetadata>
  favorites: Set<string>
  persisted: Set<string>
  selectedIds: Set<string>
}

export function rekeyIdCollections(
  from: string,
  to: string,
  collections: RekeyCollections
): void {
  const cached = collections.metadata.get(from)
  if (cached) {
    collections.metadata.delete(from)
    collections.metadata.set(to, cached)
  }
  for (const ids of [collections.favorites, collections.persisted, collections.selectedIds]) {
    if (ids.delete(from)) {
      ids.add(to)
    }
  }
}

// Le tirage aléatoire est figé : un renommage ne doit pas envoyer l'œuvre en
// fin de grille faute de rang. La copie garde les rangs et ne déplace que la
// clé renommée.
export function rekeyRanks(
  ranks: Map<string, number> | null,
  from: string,
  to: string
): Map<string, number> | null {
  const rank = ranks?.get(from)
  if (!ranks || rank === undefined) {
    return ranks
  }
  const next = new Map(ranks)
  next.delete(from)
  next.set(to, rank)
  return next
}
