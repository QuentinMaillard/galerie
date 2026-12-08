import { stat } from 'node:fs/promises'
import { basename, extname, relative } from 'node:path'
import sharp from 'sharp'
import { discoverImageFiles, stableId } from './files'
import type { ImageEntry } from '../shared/types'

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

export async function scanImages(root: string): Promise<ImageEntry[]> {
  const files = await discoverImageFiles(root)
  const entries: ImageEntry[] = []

  for (const file of files) {
    // Fichier disparu entre le parcours et la lecture : on l'ignore, mais on le
    // dit plutôt que de faire comme s'il n'avait jamais existé.
    try {
      await stat(file)
    } catch (error) {
      console.warn(`Fichier ignoré (illisible) : ${file}`, error)
      continue
    }

    const { width, height } = await readDimensions(file)
    const id = stableId(relative(root, file))

    entries.push({
      id,
      path: file,
      name: basename(file, extname(file)),
      width,
      height,
      thumbUrl: `thumb://${id}`,
      fullUrl: `image://${id}`
    })
  }

  return entries
}
