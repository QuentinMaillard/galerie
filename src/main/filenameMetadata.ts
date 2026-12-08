export interface FilenameMetadata {
  artist: string
  title: string
  year?: string
}

const YEAR = /^\d{4}$/

// Convention de nommage : `Artiste_Nom_Oeuvre_Annee`.
// Le tiret bas sépare les champs. Dans le titre, le tiret du 6 représente un
// espace ; dans l'artiste, il est conservé. L'artiste peut occuper plusieurs
// segments séparés par `_` ; le titre est le dernier segment avant l'année. Un
// nom ambigu ne doit rien inventer.
function titleWords(segment: string): string {
  return segment.replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
}

export function metadataFromFilename(stem: string): FilenameMetadata | null {
  const segments = stem
    .split('_')
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)

  if (segments.length < 2) {
    return null
  }

  let year: string | undefined
  const last = segments.at(-1)
  if (last !== undefined && /^\d+$/.test(last)) {
    // Un suffixe numérique doit être une année à quatre chiffres ; sinon le
    // nom ne respecte pas la convention et ne doit rien remplir.
    if (!YEAR.test(last)) {
      return null
    }
    year = last
    segments.pop()
  }

  // Il faut au moins un artiste et un titre après le retrait de l'année.
  if (segments.length < 2) {
    return null
  }

  const rawTitle = segments.pop()
  const artist = segments.join(' ').trim()
  const title = rawTitle === undefined ? '' : titleWords(rawTitle)

  if (!title || !artist) {
    return null
  }

  return year === undefined ? { artist, title } : { artist, title, year }
}
