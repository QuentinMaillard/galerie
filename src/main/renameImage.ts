import { rename, stat } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import type { ImageMetadata, MetadataChanges } from '../shared/types'

// Champs dont la modification change le nom dérivé du fichier. Une retouche de
// tags ou de type ne doit jamais renommer l'œuvre.
export const RENAME_TRIGGER_FIELDS = ['title', 'artist', 'year'] as const

export function triggersRename(changes: MetadataChanges): boolean {
  return RENAME_TRIGGER_FIELDS.some((field) => field in changes)
}

export class RenameCollisionError extends Error {
  constructor(readonly filename: string) {
    super(`Un fichier nommé « ${filename} » existe déjà`)
    this.name = 'RenameCollisionError'
  }
}

type RenameMetadata = Pick<ImageMetadata, 'artist' | 'title' | 'year'>

// Un champ ne doit jamais contenir le séparateur `_` ni un caractère interdit
// par macOS ou Windows. Les espaces deviennent des tirets, conformément à la
// convention de nommage.
function fieldPart(value: string): string {
  return value
    .normalize('NFC')
    .replace(/_/g, '-')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
}

export function canonicalFilename(metadata: RenameMetadata, extension: string): string | null {
  const artist = fieldPart(metadata.artist)
  const title = fieldPart(metadata.title)
  if (!artist || !title) {
    return null
  }

  const year = /^\d{4}$/.test(metadata.year.trim()) ? metadata.year.trim() : ''
  const filename = `${artist}_${title}${year ? `_${year}` : ''}${extension}`

  if (Buffer.byteLength(filename, 'utf8') > 255) {
    throw new Error('Nom de fichier trop long')
  }
  return filename
}

function sameFile(
  source: { dev: number; ino: number },
  target: { dev: number; ino: number }
): boolean {
  return source.dev === target.dev && source.ino === target.ino
}

async function exists(path: string): Promise<{ dev: number; ino: number } | null> {
  try {
    return await stat(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null
    }
    throw error
  }
}

// Renomme dans le même dossier, sans jamais écraser. Un simple changement de
// casse passe par un nom temporaire, car macOS compare les noms sans casse.
export async function renameToMatchMetadata(
  source: string,
  metadata: RenameMetadata
): Promise<string | null> {
  const filename = canonicalFilename(metadata, extname(source))
  if (!filename) {
    return null
  }

  const target = join(dirname(source), filename)
  if (basename(source).normalize('NFC') === filename) {
    return null
  }

  const sourceStats = await stat(source)
  const targetStats = await exists(target)
  if (targetStats) {
    if (!sameFile(sourceStats, targetStats)) {
      throw new RenameCollisionError(filename)
    }

    const temporary = join(dirname(source), `.${basename(source)}.${Date.now()}.rename`)
    await rename(source, temporary)
    try {
      await rename(temporary, target)
    } catch (error) {
      await rename(temporary, source).catch((restoreError) => {
        console.error(`Restauration du nom impossible : ${source}`, restoreError)
      })
      throw error
    }
    return target
  }

  await rename(source, target)
  return target
}
