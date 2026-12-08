import { exiftool } from 'exiftool-vendored'
import type { GroupedTags } from 'exiftool-vendored'
import type { ImageMetadata } from '../shared/types'

// Tags bruts d'exiftool, groupés par famille (`XMP:Title`, `IPTC:Keywords`).
// On ne lit que les champs du modèle de métadonnées ; tout le reste est ignoré.
export type TagBag = Record<string, unknown>

// Famille 0 : le préfixe `XMP:` couvre tout le namespace XMP, pas seulement
// `XMP-dc`. Les noms retenus (Title, Creator, IntellectualGenre, Subject,
// Label) ne sont pas ambigus dans ce modèle.
const TITLE = 'XMP:Title'
const ARTIST = 'XMP:Creator'
const GENRE = 'XMP:IntellectualGenre'
const SUBJECT = 'XMP:Subject'
const KEYWORDS = 'IPTC:Keywords'
const LABEL = 'XMP:Label'

const FAVORITE_LABEL = 'favori'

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
    genre: text(tags[GENRE]),
    tags: mergeTags(tags[SUBJECT], tags[KEYWORDS]),
    favorite: text(tags[LABEL]).toLowerCase() === FAVORITE_LABEL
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

export async function closeMetadataReader(): Promise<void> {
  await exiftool.end()
}
