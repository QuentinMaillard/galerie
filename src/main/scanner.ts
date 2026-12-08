import { stat } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import sharp from 'sharp'
import { discoverImageFiles, stableId } from './files'
import type { ImageEntry } from '../shared/types'

async function readDimensions(file: string): Promise<{ width: number; height: number }> {
  try {
    const meta = await sharp(file).metadata()
    if (meta.width && meta.height) {
      return { width: meta.width, height: meta.height }
    }
  } catch {
    // Dimensions inconnues : l'entrée reste affichable, sans ratio.
  }
  return { width: 0, height: 0 }
}

export async function scanImages(root: string): Promise<ImageEntry[]> {
  const files = await discoverImageFiles(root)
  const entries: ImageEntry[] = []

  for (const file of files) {
    let size = 0
    let mtimeMs = 0
    try {
      const st = await stat(file)
      size = st.size
      mtimeMs = st.mtimeMs
    } catch {
      continue
    }

    const { width, height } = await readDimensions(file)
    const id = stableId(file, size, mtimeMs)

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
