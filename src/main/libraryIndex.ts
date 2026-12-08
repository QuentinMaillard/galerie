import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { addedAtFromTimes } from './dates'

export interface IndexedFile {
  path: string
  size: number
  mtimeMs: number
  birthtimeMs: number
}

interface StoredEntry {
  path: string
  size: number
  mtimeMs: number
  addedAt: number
}

interface StoredIndex {
  folders: Record<string, StoredEntry[]>
}

function emptyIndex(): StoredIndex {
  // Un objet neuf à chaque lecture : sinon un index absent partagerait son
  // contenu mutable entre toutes les instances.
  return { folders: {} }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isEntry(value: unknown): value is StoredEntry {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.path === 'string' &&
    typeof value.size === 'number' &&
    typeof value.mtimeMs === 'number' &&
    typeof value.addedAt === 'number'
  )
}

function load(file: string): StoredIndex {
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown
    if (!isRecord(parsed) || !isRecord(parsed.folders)) {
      return emptyIndex()
    }
    const folders: Record<string, StoredEntry[]> = {}
    for (const [folder, entries] of Object.entries(parsed.folders)) {
      if (Array.isArray(entries)) {
        folders[folder] = entries.filter(isEntry)
      }
    }
    return { folders }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn('Index illisible, reconstruction à partir du disque', error)
    }
    return emptyIndex()
  }
}

function save(file: string, data: StoredIndex): void {
  try {
    mkdirSync(dirname(file), { recursive: true })
    const tmp = `${file}.tmp`
    writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
    renameSync(tmp, file)
  } catch (error) {
    // L'index est un cache : son échec ne doit pas empêcher d'afficher la
    // collection, mais il ne doit pas passer inaperçu.
    console.warn('Index non enregistré', error)
  }
}

// La taille et le mtime identifient un fichier déplacé sans lire son contenu.
// Les deux sont arrondis au même entier des deux côtés de la comparaison.
function fingerprint(size: number, mtimeMs: number): string {
  return `${size}:${Math.round(mtimeMs)}`
}

// L'index ne fait qu'une chose : retrouver la date de première détection d'un
// fichier, y compris après un déplacement. Le chemin exact gagne toujours ;
// pour un fichier déplacé, la taille et le mtime servent d'empreinte.
export class LibraryIndex {
  private data: StoredIndex

  constructor(private readonly file: string) {
    this.data = load(file)
  }

  reconcile(folder: string, files: IndexedFile[], now = Date.now()): Map<string, number> {
    const previous = this.data.folders[folder] ?? []
    const used = new Set<number>()
    const dates = new Map<string, number>()

    // Un index de chemins évite un parcours quadratique sur une collection
    // de plusieurs milliers d'œuvres.
    const byPath = new Map<string, number>()
    previous.forEach((entry, index) => {
      if (!byPath.has(entry.path)) {
        byPath.set(entry.path, index)
      }
    })

    for (const file of files) {
      const index = byPath.get(file.path)
      if (index !== undefined && !used.has(index)) {
        used.add(index)
        dates.set(file.path, previous[index].addedAt)
      }
    }

    const byFingerprint = new Map<string, number[]>()
    previous.forEach((entry, index) => {
      const key = fingerprint(entry.size, entry.mtimeMs)
      const bucket = byFingerprint.get(key)
      if (bucket) {
        bucket.push(index)
      } else {
        byFingerprint.set(key, [index])
      }
    })

    for (const file of files) {
      if (dates.has(file.path)) {
        continue
      }
      const key = fingerprint(file.size, file.mtimeMs)
      const candidates = (byFingerprint.get(key) ?? []).filter((index) => !used.has(index))

      // Deux empreintes identiques ne permettent pas de savoir laquelle est
      // laquelle : mieux vaut repartir de la date système que de se tromper.
      if (candidates.length === 1) {
        used.add(candidates[0])
        dates.set(file.path, previous[candidates[0]].addedAt)
      } else {
        dates.set(file.path, addedAtFromTimes(file.birthtimeMs, file.mtimeMs, now))
      }
    }

    this.data.folders[folder] = files.map((file) => ({
      path: file.path,
      size: file.size,
      mtimeMs: Math.round(file.mtimeMs),
      addedAt: dates.get(file.path) ?? addedAtFromTimes(file.birthtimeMs, file.mtimeMs, now)
    }))
    save(this.file, this.data)

    return dates
  }

  // Le renommage dérivé de F4.5 change l'identité sans changer l'œuvre : la
  // date d'ajout suit le nouveau chemin. Taille et mtime seront rafraîchis au
  // prochain reconcile, qui reconnaît d'abord le chemin.
  move(folder: string, from: string, to: string): void {
    const entries = this.data.folders[folder]
    if (!entries || from === to) {
      return
    }
    const moved = entries.find((entry) => entry.path === from)
    if (!moved) {
      return
    }
    moved.path = to
    // Une entrée périmée au chemin cible créerait un doublon : on l'écarte.
    this.data.folders[folder] = entries.filter(
      (entry) => entry === moved || entry.path !== to
    )
    save(this.file, this.data)
  }
}
