import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

// Résultat d'une lecture : la validation métier reste dans chaque module, ce
// qui laisse à chacun sa politique d'erreur et de récupération.
export type JsonFileResult<T> =
  | { status: 'ok'; value: T }
  // Fichier absent : premier lancement, rien à signaler.
  | { status: 'missing' }
  // Lecture impossible (droits, disque) : l'erreur est transmise à l'appelant.
  | { status: 'unreadable'; error: unknown }
  // JSON illisible ou refusé par le validateur. L'erreur n'est présente que
  // pour un JSON mal formé : un rejet du validateur n'en porte pas.
  | { status: 'invalid'; error?: unknown }

export function readJsonFile<T>(
  file: string,
  validate: (value: unknown) => T | null
): JsonFileResult<T> {
  let raw: string
  try {
    raw = readFileSync(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { status: 'missing' }
    }
    return { status: 'unreadable', error }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    return { status: 'invalid', error }
  }

  let value: T | null
  try {
    value = validate(parsed)
  } catch (error) {
    return { status: 'invalid', error }
  }

  return value === null ? { status: 'invalid' } : { status: 'ok', value }
}

// Écriture atomique : le contenu est écrit dans un fichier temporaire du même
// dossier puis renommé, pour qu'un lecteur ne voie jamais un JSON tronqué.
// L'erreur remonte : c'est à l'appelant de décider s'il l'avale.
export function writeJsonAtomic(file: string, data: unknown): void {
  mkdirSync(dirname(file), { recursive: true })
  const tmp = `${file}.tmp`
  writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
  renameSync(tmp, file)
}
