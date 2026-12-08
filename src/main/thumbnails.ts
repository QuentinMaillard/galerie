import { app } from 'electron'
import { join } from 'node:path'
import { existsSync, mkdirSync, renameSync } from 'node:fs'
import sharp from 'sharp'

const THUMB_WIDTH = 480
const THUMB_QUALITY = 80

// id -> chemin source. Reconstruit à chaque scan (cache en mémoire uniquement).
let registry = new Map<string, string>()

export function setRegistry(entries: { id: string; path: string }[]): void {
  registry = new Map(entries.map((entry) => [entry.id, entry.path]))
}

function thumbnailsDir(): string {
  return join(app.getPath('userData'), 'thumbnails')
}

function cachePath(id: string): string {
  return join(thumbnailsDir(), `${id}.jpg`)
}

const pending = new Map<string, Promise<string>>()

export async function getOrCreateThumbnail(id: string): Promise<string> {
  const target = cachePath(id)
  if (existsSync(target)) {
    return target
  }

  const source = registry.get(id)
  if (!source) {
    throw new Error(`Unknown thumbnail id: ${id}`)
  }

  const inFlight = pending.get(id)
  if (inFlight) {
    return inFlight
  }

  const job = (async () => {
    mkdirSync(thumbnailsDir(), { recursive: true })
    const tmp = `${target}.tmp`
    await sharp(source)
      .rotate()
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: THUMB_QUALITY })
      .toFile(tmp)
    renameSync(tmp, target)
    return target
  })()

  pending.set(id, job)
  try {
    return await job
  } finally {
    pending.delete(id)
  }
}
