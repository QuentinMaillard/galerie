import { exiftool } from 'exiftool-vendored'
import type { GroupedTags, WriteTags } from 'exiftool-vendored'
import type { ImageMetadata, MetadataChanges } from '../shared/types'
import { missingFilenameFields } from './filenameBackfill'

// Tags bruts d'exiftool, groupés par famille (`XMP:Title`, `IPTC:Keywords`).
// On ne lit que les champs du modèle de métadonnées ; tout le reste est ignoré.
export type TagBag = Record<string, unknown>

// Famille 0 : le préfixe `XMP:` couvre tout le namespace XMP, pas seulement
// `XMP-dc`. Les noms retenus (Title, Creator, Type, IntellectualGenre, Date,
// Subject, Marked) ne sont pas ambigus dans ce modèle.
const TITLE = 'XMP:Title'
const ARTIST = 'XMP:Creator'
// `dc:relation` est le champ texte standard le plus proche d'une appartenance
// à une collection ; il voyage avec le fichier comme les autres champs DC.
const COLLECTION = 'XMP:Relation'
const TYPE = 'XMP:Type'
const MOVEMENT = 'XMP:IntellectualGenre'
const DATE = 'XMP:Date'
const SUBJECT = 'XMP:Subject'
const KEYWORDS = 'IPTC:Keywords'
const DESCRIPTION = 'XMP:Description'
// Booléen standard XMP, distinct de `Label` : les étiquettes couleur du
// système (Finder, Explorateur) ne sont donc ni lues ni modifiées.
const MARKED = 'XMP:Marked'

// `-overwrite_original` évite les fichiers `_original` dans la collection ;
// `-P` préserve la date de modification, donc la clé du cache de miniatures.
const WRITE_ARGS = ['-overwrite_original', '-P']

// Les écritures d'une même œuvre sont sérialisées : deux champs modifiés coup
// sur coup ne doivent pas lancer deux exiftool concurrents sur le même fichier.
// La file est un simple cache en mémoire, vidé dès qu'elle se termine.
const writeQueues = new Map<string, Promise<void>>()

function enqueueWrite<T>(file: string, task: () => Promise<T>): Promise<T> {
  const previous = writeQueues.get(file) ?? Promise.resolve()
  const result = previous.then(task, task)
  const settled = result.then(
    () => {},
    () => {}
  )
  writeQueues.set(file, settled)
  void settled.then(() => {
    if (writeQueues.get(file) === settled) {
      writeQueues.delete(file)
    }
  })
  return result
}

// ExifTool rend un booléen, mais certains conteneurs ou versions peuvent le
// restituer en texte : on tolère les deux, comme pour les autres champs.
function flag(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value
  }
  if (typeof value === 'number') {
    return value !== 0
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized === 'true' || normalized === '1'
  }
  return false
}

function text(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim()
  }
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
      .join(', ')
  }
  return ''
}

// Les listes Type et Mouvement sont stockées comme des listes, mais certains
// outils peuvent les rendre en texte séparé par des points-virgules. On accepte
// les deux formes et on fusionne sans doublon.
function listFromText(value: unknown): string[] {
  const sources = Array.isArray(value) ? value : [value]
  const parts = sources.flatMap((source) =>
    typeof source === 'string' ? source.split(';') : []
  )
  return mergeTags(parts)
}

// `XMP-dc:Date` est un champ date : exiftool peut le rendre en nombre, en
// chaîne ou en objet structuré. L'app n'affiche que l'année, qui est la
// précision utile pour une œuvre picturale.
function yearText(value: unknown): string {
  const candidate = Array.isArray(value) ? value[0] : value
  if (typeof candidate === 'number') {
    return Number.isInteger(candidate) ? String(candidate) : ''
  }
  if (typeof candidate === 'string') {
    const match = candidate.match(/\b(\d{4})\b/)
    return match ? match[1] : ''
  }
  if (candidate && typeof candidate === 'object' && 'year' in candidate) {
    const year = (candidate as { year: unknown }).year
    return typeof year === 'number' ? String(year) : ''
  }
  return ''
}

// Un tag est une chaîne libre, insensible à la casse : on fusionne les deux
// sources en gardant l'orthographe de la première apparition.
export function mergeTags(...sources: unknown[]): string[] {
  const seen = new Set<string>()
  const tags: string[] = []

  for (const source of sources) {
    const values = Array.isArray(source) ? source : [source]
    for (const value of values) {
      if (typeof value !== 'string') {
        continue
      }
      const tag = value.trim()
      const key = tag.toLowerCase()
      if (!tag || seen.has(key)) {
        continue
      }
      seen.add(key)
      tags.push(tag)
    }
  }

  return tags
}

export function toImageMetadata(input: TagBag | GroupedTags): ImageMetadata {
  // GroupedTags est une interface nominative : au-delà du typage, c'est bien un
  // dictionnaire de tags indexé par famille.
  const tags = input as TagBag
  return {
    title: text(tags[TITLE]),
    artist: text(tags[ARTIST]),
    collection: text(tags[COLLECTION]),
    types: mergeTags(tags[TYPE]),
    movements: listFromText(tags[MOVEMENT]),
    year: yearText(tags[DATE]),
    tags: mergeTags(tags[SUBJECT], tags[KEYWORDS]),
    favorite: flag(tags[MARKED]),
    comment: text(tags[DESCRIPTION])
  }
}

export async function readImageMetadata(file: string): Promise<ImageMetadata> {
  // `-fast` par défaut d'exiftool s'arrête avant la fin du payload : des tags
  // XMP de PNG ou de TIFF écrits après les données image seraient perdus sans
  // le moindre avertissement.
  const tags = await exiftool.read(file, { groupNames: true, readArgs: [] })

  // Un fichier peut livrer des tags tout en signalant un XMP corrompu : sans
  // cette trace, une lecture partielle passerait pour une absence normale.
  if (tags.errors && tags.errors.length > 0) {
    console.warn(`Erreurs de métadonnées : ${file}`, tags.errors)
  }
  if (tags.warnings && tags.warnings.length > 0) {
    console.warn(`Avertissements de métadonnées : ${file}`, tags.warnings)
  }

  return toImageMetadata(tags)
}

// Bascule le favori dans le booléen XMP standard `Marked`. Le fichier reste la
// source de vérité : on relit l'état avant d'écrire, afin d'éviter une écriture
// inutile. Le retrait supprime la propriété au lieu d'écrire « faux », pour ne
// pas laisser de valeur contradictoire dans les autres visionneuses.
export function writeFavorite(file: string, favorite: boolean): Promise<void> {
  return enqueueWrite(file, async () => {
    const current = await readImageMetadata(file)
    if (current.favorite === favorite) {
      return
    }

    // `Marked` est le nom court d'exiftool pour `XMP-xmp:Marked` ; les noms
    // préfixés ne figurent pas tous dans le type `WriteTags`.
    await exiftool.write(file, { Marked: favorite ? true : null }, { writeArgs: WRITE_ARGS })
  })
}

// Écrit uniquement les champs fournis. Les groupes sont nommés explicitement
// pour ne pas laisser exiftool propager un champ vers EXIF, IPTC ou une
// étiquette système : le modèle de la spec reste la seule surface touchée.
// Le corps est extrait pour que `writeMissingFromFilename` l'exécute dans sa
// propre tâche sérialisée sans réenfiler une seconde écriture.
async function writeChanges(
  file: string,
  changes: MetadataChanges
): Promise<ImageMetadata> {
  const tags: Record<string, unknown> = {}

  if (changes.title !== undefined) {
    tags['XMP-dc:Title'] = changes.title.trim() || null
  }
  if (changes.artist !== undefined) {
    tags['XMP-dc:Creator'] = changes.artist.trim() || null
  }
  if (changes.collection !== undefined) {
    tags['XMP-dc:Relation'] = changes.collection.trim() || null
  }
  if (changes.types !== undefined) {
    const values = mergeTags(changes.types)
    tags['XMP-dc:Type'] = values.length > 0 ? values : null
  }
  if (changes.movements !== undefined) {
    // `IntellectualGenre` est une propriété simple : on y range la liste
    // lisible séparée par des points-virgules, et la lecture la redécoupe.
    // C'est le champ le plus proche du mouvement pour les autres outils.
    const values = mergeTags(changes.movements)
    tags['XMP-iptcCore:IntellectualGenre'] = values.length > 0 ? values.join('; ') : null
  }
  if (changes.year !== undefined) {
    tags['XMP-dc:Date'] = changes.year.trim() || null
  }
  if (changes.tags !== undefined) {
    const tagsValue = mergeTags(changes.tags)
    // Les deux sources sont maintenues ensemble : le modèle de lecture les
    // fusionne, et les outils qui ne lisent qu'IPTC ou que XMP voient la
    // même liste.
    tags['XMP-dc:Subject'] = tagsValue.length > 0 ? tagsValue : null
    tags['IPTC:Keywords'] = tagsValue.length > 0 ? tagsValue : null
  }
  if (changes.comment !== undefined) {
    // Une seule description, sans version par langue : le champ vidé disparaît
    // au lieu de laisser une chaîne vide dans le fichier.
    tags['XMP-dc:Description'] = changes.comment.trim() || null
  }

  if (Object.keys(tags).length === 0) {
    return readImageMetadata(file)
  }

  // Les noms de groupe complets sont acceptés à l'exécution mais absents du
  // type `WriteTags` ; le cast documente cette limite du typage.
  await exiftool.write(file, tags as unknown as WriteTags, { writeArgs: WRITE_ARGS })

  // Relecture dans la même tâche sérialisée : aucune écriture suivante ne
  // peut s'intercaler, et le renderer reçoit l'état réel du fichier.
  return readImageMetadata(file)
}

export function writeMetadata(
  file: string,
  changes: MetadataChanges
): Promise<ImageMetadata> {
  return enqueueWrite(file, () => writeChanges(file, changes))
}

// Complète depuis le nom de fichier les seuls champs encore vides. La lecture,
// le calcul et l'écriture vivent dans la même tâche sérialisée : une édition
// utilisateur en attente est appliquée avant, et son titre ne peut donc pas
// être écrasé par un état lu plus tôt. Rend l'état relu et indique si une
// écriture a eu lieu.
export function writeMissingFromFilename(
  file: string
): Promise<{ metadata: ImageMetadata; wrote: boolean }> {
  return enqueueWrite(file, async () => {
    const current = await readImageMetadata(file)
    const changes = missingFilenameFields(file, current)
    if (!changes) {
      return { metadata: current, wrote: false }
    }
    const metadata = await writeChanges(file, changes)
    return { metadata, wrote: true }
  })
}

export async function closeMetadataReader(): Promise<void> {
  await exiftool.end()
}
