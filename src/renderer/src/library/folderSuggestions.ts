import { folderSegments } from './folders'

// Un millésime à quatre chiffres, isolé dans le nom d'un dossier. On accepte
// les années 1000 à 2099 : au-delà, il s'agit presque sûrement d'un numéro.
function yearInSegment(segment: string): string | null {
  return segment.match(/(?:^|\D)((?:1\d{3}|20\d{2}))(?!\d)/)?.[1] ?? null
}

// La suggestion vient d'un seul lieu : le dossier choisi par le filtre actif,
// sinon le dossier parent immédiat du fichier. Aucune remontée d'ancêtre et
// aucune comparaison avec un vocabulaire : le nom du lieu est proposé tel quel.
export function folderSuggestion(folder: string): string | null {
  return folderSegments(folder).at(-1) ?? null
}

// L'année ne se déduit pas d'un autre dossier : elle se lit dans le lieu
// proposé, et seulement si ce lieu porte un millésime.
export function yearSuggestion(folder: string): string | null {
  const segment = folderSuggestion(folder)
  return segment ? yearInSegment(segment) : null
}
