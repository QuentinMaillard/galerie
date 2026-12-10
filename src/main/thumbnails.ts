import { app } from 'electron'
import { join } from 'node:path'
import { existsSync, renameSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import sharp from 'sharp'
import { getSourcePath } from './registry'
import { prepareCacheDir, thumbnailCacheKey, clearCacheDir } from './thumbnailCache'

// 960 px couvre une colonne de 300 px CSS sur un écran 2x, avec de la marge.
const THUMB_WIDTH = 960
const THUMB_QUALITY = 85

// Toute modification de ces paramètres doit changer la spécification : le cache
// est alors purgé au prochain scan. v3 : les clés de cache sont désormais
// dérivées du fichier source, les anciennes (identité seule) sont périmées.
const THUMB_SPEC = `${THUMB_WIDTH}px-q${THUMB_QUALITY}-444-v3`

let prepared = false

function thumbnailsDir(): string {
  return join(app.getPath('userData'), 'thumbnails')
}

function ensureCache(): void {
  if (prepared) {
    return
  }
  prepareCacheDir(thumbnailsDir(), THUMB_SPEC)
  prepared = true
}

function cachePath(key: string): string {
  return join(thumbnailsDir(), `${key}.jpg`)
}

const pending = new Map<string, Promise<string>>()

// Une reconstruction en cours bloque les nouvelles demandes : elles attendent
// que le dossier soit vidé et recréé pour ne pas écrire dans un cache jeté.
let rebuilding: Promise<void> | null = null

// Une requête déjà lancée mais pas encore inscrite dans `pending` échapperait
// à cette attente : la génération lui fait recommencer après la purge.
let generation = 0

export async function rebuildThumbnailCache(): Promise<void> {
  if (rebuilding) {
    return rebuilding
  }
  generation += 1
  rebuilding = (async () => {
    await Promise.allSettled([...pending.values()])
    clearCacheDir(thumbnailsDir())
    prepared = false
    ensureCache()
  })().finally(() => {
    rebuilding = null
  })
  return rebuilding
}

export async function getOrCreateThumbnail(id: string): Promise<string> {
  for (;;) {
    if (rebuilding) {
      await rebuilding
    }
    const startedAt = generation
    try {
      const path = await createThumbnail(id)
      if (startedAt === generation) {
        return path
      }
    } catch (error) {
      // Une reconstruction a pu vider le dossier sous nos pieds : on réessaie.
      // Toute autre erreur remonte telle quelle.
      if (startedAt === generation) {
        throw error
      }
    }
  }
}

async function createThumbnail(id: string): Promise<string> {
  ensureCache()

  const source = getSourcePath(id)
  if (!source) {
    throw new Error(`Unknown thumbnail id: ${id}`)
  }

  const fileStat = await stat(source)
  const key = thumbnailCacheKey(source, fileStat.size, fileStat.mtimeMs)
  const target = cachePath(key)
  if (existsSync(target)) {
    return target
  }

  const inFlight = pending.get(key)
  if (inFlight) {
    return inFlight
  }

  const job = (async () => {
    const tmp = `${target}.tmp`
    await sharp(source)
      .rotate()
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .jpeg({ quality: THUMB_QUALITY, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toFile(tmp)
    renameSync(tmp, target)
    return target
  })()

  pending.set(key, job)
  try {
    return await job
  } finally {
    pending.delete(key)
  }
}
