import { readdir } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { createHash } from 'node:crypto'

const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tiff'])

export function isSupportedImage(filename: string): boolean {
  return SUPPORTED_EXTENSIONS.has(extname(filename).toLowerCase())
}

export async function discoverImageFiles(root: string): Promise<string[]> {
  const results: string[] = []

  async function walk(dir: string): Promise<void> {
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        await walk(full)
      } else if (entry.isFile() && isSupportedImage(entry.name)) {
        results.push(full)
      }
    }
  }

  await walk(root)
  return results
}

export function stableId(filePath: string, size: number, mtimeMs: number): string {
  return createHash('sha256')
    .update(`${filePath}\u0000${size}\u0000${mtimeMs}`)
    .digest('hex')
}
