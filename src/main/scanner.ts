import { stat } from 'node:fs/promises'
import type { Stats } from 'node:fs'
import { basename, extname, relative, sep } from 'node:path'
import sharp from 'sharp'
import { discoverImageFilesDetailed, stableId } from './files'
import { addedAtFromTimes } from './dates'
import type { ImageEntry } from '../shared/types'

// Miniatures et dimensions coûtent cher : on borne les décodages simultanés
// pour ne pas ouvrir des milliers de fichiers d'un coup. Les vignettes sont
// générées à la demande par le protocole, pas ici.
const SCAN_CONCURRENCY = 8

export type ScannedImage = ImageEntry & {
  path: string
  size: number
  mtimeMs: number
  birthtimeMs: number
}

// L'index peut fournir les dimensions d'un fichier inchangé. `undefined`
// signifie qu'il faut les relire.
export type CachedDimensions = (
  file: string,
  stats: Stats
) => { width: number; height: number } | undefined

async function readDimensions(file: string): Promise<{ width: number; height: number }> {
  try {
    const meta = await sharp(file).metadata()
    if (meta.width && meta.height) {
      return { width: meta.width, height: meta.height }
    }
  } catch (error) {
    // Dimensions inconnues : l'entrée reste affichable, sans ratio, mais on
    // garde une trace du fichier qui a résisté.
    console.warn(`Dimensions illisibles : ${file}`, error)
  }
  return { width: 0, height: 0 }
}

export async function scanFile(
  root: string,
  file: string,
  cachedDimensions?: CachedDimensions
): Promise<ScannedImage | null> {
  // Fichier disparu entre le parcours et la lecture : on l'ignore, mais on le
  // dit plutôt que de faire comme s'il n'avait jamais existé.
  let stats
  try {
    stats = await stat(file)
  } catch (error) {
    console.warn(`Fichier ignoré (illisible) : ${file}`, error)
    return null
  }

  const { width, height } =
    cachedDimensions?.(file, stats) ?? (await readDimensions(file))
  const relativePath = relative(root, file)
  const id = stableId(relativePath)

  return {
    id,
    path: file,
    relativePath: relativePath.split(sep).join('/'),
    name: basename(file, extname(file)),
    width,
    height,
    thumbUrl: `thumb://${id}`,
    fullUrl: `image://${id}`,
    addedAt: addedAtFromTimes(stats.birthtimeMs, stats.mtimeMs, Date.now()),
    size: stats.size,
    mtimeMs: stats.mtimeMs,
    birthtimeMs: stats.birthtimeMs
  }
}

export interface ImageScan {
  images: ScannedImage[]
  // Faux quand un sous-dossier n'a pas pu être parcouru : l'index doit alors
  // conserver les œuvres absentes de ce scan partiel.
  complete: boolean
}

export async function scanImagesDetailed(
  root: string,
  cachedDimensions?: CachedDimensions
): Promise<ImageScan> {
  const { files, complete } = await discoverImageFilesDetailed(root)
  const entries: ScannedImage[] = []

  for (let start = 0; start < files.length; start += SCAN_CONCURRENCY) {
    const batch = files.slice(start, start + SCAN_CONCURRENCY)
    const scanned = await Promise.all(
      batch.map((file) => scanFile(root, file, cachedDimensions))
    )
    for (const entry of scanned) {
      if (entry) {
        entries.push(entry)
      }
    }
  }

  return { images: entries, complete }
}

export async function scanImages(
  root: string,
  cachedDimensions?: CachedDimensions
): Promise<ScannedImage[]> {
  return (await scanImagesDetailed(root, cachedDimensions)).images
}

// Le chemin reste dans le processus principal : le renderer n'en a plus besoin
// et l'IPC ne transporte que ce qui s'affiche.
export function toImageEntry(image: ScannedImage): ImageEntry {
  return {
    id: image.id,
    name: image.name,
    relativePath: image.relativePath,
    width: image.width,
    height: image.height,
    thumbUrl: image.thumbUrl,
    fullUrl: image.fullUrl,
    addedAt: image.addedAt
  }
}

// La date d'ajout est recalculée par l'index de première détection ; les
// empreintes de fichier restent dans le processus principal.
export function withAddedAt(image: ScannedImage, addedAt: number): ScannedImage {
  return { ...image, addedAt }
}
