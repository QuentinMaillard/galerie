export interface FilenameMetadata {
  artist: string
  title: string
  year?: string
}

const YEAR = /^\d{4}$/
// Suffixes ajoutés par les systèmes de fichiers lors d'une copie : ils ne font
// pas partie du nom conventionnel et rendraient l'artiste ou le titre faux.
// Le suffixe peut être collé à un autre champ par `_` (`1872_copie`), d'où le
// contrôle sur chaque segment et non sur le seul segment final.
const COPY_NUMBER = /^(\(\d+\)|.* \(\d+\))$/
const COPY_WORD = /^(copie|copy|.* (copie|copy))$/i

function copySegment(segment: string): boolean {
  return COPY_NUMBER.test(segment) || COPY_WORD.test(segment)
}

// Un nom ambigu ne doit rien inventer : ni un segment final qui commence par
// quatre chiffres sans être exactement une année, ni un suffixe de copie sur
// n'importe quel segment.
function ambiguousFinalSegment(segment: string): boolean {
  return /^\d{4}/.test(segment) && !YEAR.test(segment)
}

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

  // Un suffixe de copie sur n'importe quel segment condamne le nom entier :
  // après découpe, `1872_copie` et `Titre_(1)` sont des segments distincts.
  if (segments.some(copySegment)) {
    return null
  }

  let year: string | undefined
  const last = segments.at(-1)
  if (last !== undefined && ambiguousFinalSegment(last)) {
    return null
  }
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
