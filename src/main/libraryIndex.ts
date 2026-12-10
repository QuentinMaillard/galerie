import type { ImageMetadata } from '../shared/types'
import { addedAtFromTimes } from './dates'
import { readJsonFile, writeJsonAtomic } from './jsonFile'

export interface IndexedFile {
  id: string
  path: string
  size: number
  mtimeMs: number
  birthtimeMs: number
  // Dimensions lues au dernier scan. Elles évitent de redécoder l'image
  // lorsqu'on revient sur un coffre chaud.
  width?: number
  height?: number
}

export interface StoredEntry {
  // Absent des index écrits avant F5 ; `reconcile` le comble au premier scan.
  id?: string
  path: string
  size: number
  mtimeMs: number
  addedAt: number
  // Absentes des index écrits avant F18 ; le prochain scan les comble.
  width?: number
  height?: number
  // Absente tant que le warmup n'a pas lu l'œuvre, ou périmée après une
  // modification du fichier.
  metadata?: ImageMetadata
  // Vrai une fois que le remplissage depuis le nom de fichier a réussi (ou
  // n'a rien eu à écrire). Un échec le laisse faux pour être retenté au
  // prochain warmup, et sans cette trace un nom hors convention serait relu à
  // chaque lancement.
  backfilled?: boolean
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

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isImageMetadata(value: unknown): value is ImageMetadata {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.title === 'string' &&
    typeof value.artist === 'string' &&
    (value.collection === undefined || typeof value.collection === 'string') &&
    typeof value.year === 'string' &&
    typeof value.favorite === 'boolean' &&
    typeof value.comment === 'string' &&
    isStringArray(value.types) &&
    isStringArray(value.movements) &&
    isStringArray(value.tags)
  )
}

function isEntry(value: unknown): value is StoredEntry {
  if (!isRecord(value)) {
    return false
  }
  return (
    (value.id === undefined || typeof value.id === 'string') &&
    (value.backfilled === undefined || typeof value.backfilled === 'boolean') &&
    (value.width === undefined ||
      (typeof value.width === 'number' && Number.isFinite(value.width))) &&
    (value.height === undefined ||
      (typeof value.height === 'number' && Number.isFinite(value.height))) &&
    typeof value.path === 'string' &&
    typeof value.size === 'number' &&
    typeof value.mtimeMs === 'number' &&
    typeof value.addedAt === 'number'
  )
}

function parseStoredIndex(parsed: unknown): StoredIndex | null {
  if (!isRecord(parsed) || !isRecord(parsed.folders)) {
    return null
  }
  const folders: Record<string, StoredEntry[]> = {}
  for (const [folder, entries] of Object.entries(parsed.folders)) {
    if (Array.isArray(entries)) {
      folders[folder] = entries.filter(isEntry).map((entry) => {
        // Une métadonnée corrompue ne doit pas coûter la date d'ajout : on
        // l'écarte et le warmup la relira.
        if (entry.metadata !== undefined && !isImageMetadata(entry.metadata)) {
          const clean = { ...entry }
          delete clean.metadata
          return clean
        }
        // Les index écrits avant l'ajout de Collection n'ont pas ce champ :
        // on le complète sans jeter le cache de métadonnées.
        if (entry.metadata !== undefined && entry.metadata.collection === undefined) {
          return { ...entry, metadata: { ...entry.metadata, collection: '' } }
        }
        return entry
      })
    }
  }
  return { folders }
}

function load(file: string): StoredIndex {
  const result = readJsonFile(file, parseStoredIndex)
  if (result.status === 'ok') {
    return result.value
  }
  // Un fichier absent est normal ; un JSON mal formé mérite une trace, alors
  // qu'une structure refusée est simplement reconstruite.
  const malformed = result.status === 'invalid' && result.error !== undefined
  if (result.status === 'unreadable' || malformed) {
    console.warn('Index illisible, reconstruction à partir du disque', result.error)
  }
  return emptyIndex()
}

function save(file: string, data: StoredIndex): void {
  try {
    writeJsonAtomic(file, data)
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

// L'index fait deux choses indissociables : retrouver la date de première
// détection d'un fichier, y compris après un déplacement, et garder les
// métadonnées déjà lues pour ne pas repayer exiftool à chaque lancement. Le
// chemin exact gagne toujours ; pour un fichier déplacé, la taille et le mtime
// servent d'empreinte.
export class LibraryIndex {
  private data: StoredIndex

  constructor(private readonly file: string) {
    this.data = load(file)
  }

  reconcile(
    folder: string,
    files: IndexedFile[],
    now = Date.now(),
    complete = true
  ): Map<string, number> {
    const previous = this.data.folders[folder] ?? []
    const used = new Set<number>()
    const dates = new Map<string, number>()
    const preserved = new Map<string, ImageMetadata>()
    const backfilled = new Set<string>()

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
        const entry = previous[index]
        dates.set(file.path, entry.addedAt)
        // Même chemin mais empreinte changée : le fichier a été modifié, la
        // métadonnée en cache ne vaut plus.
        if (
          entry.metadata &&
          fingerprint(entry.size, entry.mtimeMs) === fingerprint(file.size, file.mtimeMs)
        ) {
          preserved.set(file.path, entry.metadata)
        }
        if (entry.backfilled) {
          backfilled.add(file.path)
        }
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
        const entry = previous[candidates[0]]
        dates.set(file.path, entry.addedAt)
        if (entry.metadata) {
          preserved.set(file.path, entry.metadata)
        }
        if (entry.backfilled) {
          backfilled.add(file.path)
        }
      } else {
        dates.set(file.path, addedAtFromTimes(file.birthtimeMs, file.mtimeMs, now))
      }
    }

    const reconciled = files.map((file) => {
      const entry: StoredEntry = {
        id: file.id,
        path: file.path,
        size: file.size,
        mtimeMs: Math.round(file.mtimeMs),
        addedAt:
          dates.get(file.path) ?? addedAtFromTimes(file.birthtimeMs, file.mtimeMs, now)
      }
      if (file.width !== undefined && file.height !== undefined) {
        entry.width = file.width
        entry.height = file.height
      }
      const metadata = preserved.get(file.path)
      if (metadata) {
        entry.metadata = metadata
      }
      if (backfilled.has(file.path)) {
        entry.backfilled = true
      }
      return entry
    })

    // Un scan partiel ne prouve pas qu'un fichier a disparu : on garde les
    // entrées qu'il n'a pas vues, avec leur date et leurs métadonnées. Un scan
    // complet, lui, fait foi et les écarte.
    if (!complete) {
      const seen = new Set(files.map((file) => file.path))
      previous.forEach((entry, index) => {
        if (!used.has(index) && !seen.has(entry.path)) {
          reconciled.push(entry)
        }
      })
    }

    this.data.folders[folder] = reconciled
    save(this.file, this.data)

    return dates
  }

  // Vue en lecture pour reconstruire les œuvres d'un scan partiel : les
  // entrées restent la propriété de l'index.
  entries(folder: string): StoredEntry[] {
    return [...(this.data.folders[folder] ?? [])]
  }

  // Un scan consulte les dimensions de chaque fichier : la table est construite
  // une fois pour le dossier, pas une fois par image.
  dimensionsLookup(
    folder: string
  ): (
    path: string,
    size: number,
    mtimeMs: number
  ) => { width: number; height: number } | undefined {
    const entries = new Map(
      (this.data.folders[folder] ?? []).map((entry) => [entry.path, entry])
    )
    return (path, size, mtimeMs) => {
      const entry = entries.get(path)
      if (
        !entry ||
        entry.width === undefined ||
        entry.height === undefined ||
        // Une lecture en échec a laissé 0×0 : elle doit être retentée.
        entry.width <= 0 ||
        entry.height <= 0 ||
        fingerprint(entry.size, entry.mtimeMs) !== fingerprint(size, mtimeMs)
      ) {
        return undefined
      }
      return { width: entry.width, height: entry.height }
    }
  }

  // Clé = identifiant d'œuvre : c'est la seule identité que connaît le
  // renderer. Les entrées d'un ancien index sans id sont ignorées jusqu'au
  // prochain reconcile.
  metadataMap(folder: string): Map<string, ImageMetadata> {
    const map = new Map<string, ImageMetadata>()
    for (const entry of this.data.folders[folder] ?? []) {
      if (entry.id && entry.metadata) {
        map.set(entry.id, entry.metadata)
      }
    }
    return map
  }

  // Le warmup relit ce qui n'a pas encore de métadonnées, et ce dont le
  // remplissage depuis le nom de fichier n'a pas encore réussi (index écrit
  // avant l'introduction de cette étape, échec précédent, par exemple).
  missingMetadata(folder: string, files: readonly IndexedFile[]): IndexedFile[] {
    const known = new Map(
      (this.data.folders[folder] ?? []).map((entry) => [entry.path, entry])
    )
    return files.filter((file) => {
      const entry = known.get(file.path)
      return !entry?.metadata || !entry.backfilled
    })
  }

  // Mise à jour en mémoire seulement : le warmup regroupe les écritures et
  // appelle `flush` par lots pour ne pas réécrire le JSON à chaque fichier.
  rememberMetadata(folder: string, file: IndexedFile, metadata: ImageMetadata): void {
    const entries = this.data.folders[folder] ?? (this.data.folders[folder] = [])
    const byPath = new Map(entries.map((entry) => [entry.path, entry]))
    // Écriture autoritaire (après exiftool) : l'empreinte reçue est la plus
    // fraîche, même si elle diffère de celle du dernier scan.
    this.storeMetadata(entries, byPath, file, metadata, false)
  }

  // Le préchauffage lit plusieurs fichiers en parallèle : construire la table
  // des chemins une fois par lot évite un parcours quadratique de la collection.
  rememberMetadataBatch(
    folder: string,
    records: ReadonlyArray<{
      file: IndexedFile
      metadata: ImageMetadata
      backfilled: boolean
    }>
  ): Set<string> {
    const entries = this.data.folders[folder] ?? (this.data.folders[folder] = [])
    const byPath = new Map(entries.map((entry) => [entry.path, entry]))
    const accepted = new Set<string>()
    for (const record of records) {
      if (
        this.storeMetadata(
          entries,
          byPath,
          record.file,
          record.metadata,
          true,
          record.backfilled
        )
      ) {
        accepted.add(record.file.path)
      }
    }
    return accepted
  }

  private storeMetadata(
    entries: StoredEntry[],
    byPath: Map<string, StoredEntry>,
    file: IndexedFile,
    metadata: ImageMetadata,
    guardStale: boolean,
    markBackfilled = false
  ): boolean {
    const existing = byPath.get(file.path)
    if (existing) {
      // Une lecture de warmup commencée avant une écriture ne doit pas écraser
      // l'entrée fraîche. La garde ne vaut que pour le warmup : une écriture
      // autoritaire apporte précisément la nouvelle empreinte. Si taille et
      // mtime n'ont pas bougé, on ne peut pas distinguer les deux cas.
      if (
        guardStale &&
        fingerprint(existing.size, existing.mtimeMs) !==
          fingerprint(file.size, file.mtimeMs)
      ) {
        return false
      }
      existing.id = file.id
      existing.size = file.size
      existing.mtimeMs = Math.round(file.mtimeMs)
      if (file.width !== undefined && file.height !== undefined) {
        existing.width = file.width
        existing.height = file.height
      }
      existing.metadata = metadata
      if (markBackfilled) {
        existing.backfilled = true
      }
      return true
    }

    const entry: StoredEntry = {
      id: file.id,
      path: file.path,
      size: file.size,
      mtimeMs: Math.round(file.mtimeMs),
      addedAt: addedAtFromTimes(file.birthtimeMs, file.mtimeMs, Date.now()),
      metadata
    }
    if (file.width !== undefined && file.height !== undefined) {
      entry.width = file.width
      entry.height = file.height
    }
    if (markBackfilled) {
      entry.backfilled = true
    }
    entries.push(entry)
    byPath.set(entry.path, entry)
    return true
  }

  // Une écriture qui ne change pas les métadonnées du catalogue (bascule de
  // favori) doit quand même rafraîchir l'empreinte, sinon le prochain scan
  // croirait le fichier modifié et jetterait les métadonnées en cache. Le
  // favori, lui, change réellement : on le reporte dans l'entrée.
  refreshFile(folder: string, file: IndexedFile, favorite?: boolean): void {
    const entry = (this.data.folders[folder] ?? []).find(
      (candidate) => candidate.path === file.path
    )
    if (!entry) {
      return
    }
    entry.id = file.id
    entry.size = file.size
    entry.mtimeMs = Math.round(file.mtimeMs)
    if (file.width !== undefined && file.height !== undefined) {
      entry.width = file.width
      entry.height = file.height
    }
    if (favorite !== undefined && entry.metadata) {
      entry.metadata = { ...entry.metadata, favorite }
    }
  }

  flush(): void {
    save(this.file, this.data)
  }

  // La surveillance retrouve l'œuvre par son chemin ou par son empreinte, sans
  // attendre un scan complet du dossier.
  findByPath(folder: string, path: string): StoredEntry | undefined {
    return (this.data.folders[folder] ?? []).find((entry) => entry.path === path)
  }

  // Deux fichiers de même empreinte ne permettent pas de savoir lequel a été
  // déplacé : mieux vaut ne rien affirmer que changer la mauvaise identité.
  findByFingerprint(
    folder: string,
    size: number,
    mtimeMs: number,
    excludePath?: string
  ): StoredEntry | null {
    const key = fingerprint(size, mtimeMs)
    const matches = (this.data.folders[folder] ?? []).filter(
      (entry) =>
        entry.path !== excludePath && fingerprint(entry.size, entry.mtimeMs) === key
    )
    return matches.length === 1 ? matches[0] : null
  }

  // Un événement de surveillance apporte l'empreinte fraîche. Le chemin garde
  // sa date d'ajout ; une métadonnée relue remplace la précédente. Sans
  // métadonnée (fichier illisible), on conserve ce que l'app sait déjà.
  rememberWatched(
    folder: string,
    file: IndexedFile,
    metadata?: ImageMetadata,
    now = Date.now(),
    backfilled = false
  ): { id: string; addedAt: number } {
    const entries = this.data.folders[folder] ?? (this.data.folders[folder] = [])
    const existing = entries.find((entry) => entry.path === file.path)
    if (existing) {
      existing.id = file.id
      existing.size = file.size
      existing.mtimeMs = Math.round(file.mtimeMs)
      if (file.width !== undefined && file.height !== undefined) {
        existing.width = file.width
        existing.height = file.height
      }
      if (metadata) {
        existing.metadata = metadata
        // Une lecture de repli ne doit pas rétrograder un backfill déjà réussi.
        if (backfilled) {
          existing.backfilled = true
        }
      }
      return { id: file.id, addedAt: existing.addedAt }
    }

    const entry: StoredEntry = {
      id: file.id,
      path: file.path,
      size: file.size,
      mtimeMs: Math.round(file.mtimeMs),
      addedAt: addedAtFromTimes(file.birthtimeMs, file.mtimeMs, now)
    }
    if (file.width !== undefined && file.height !== undefined) {
      entry.width = file.width
      entry.height = file.height
    }
    if (metadata) {
      entry.metadata = metadata
      entry.backfilled = backfilled
    }
    entries.push(entry)
    return { id: file.id, addedAt: entry.addedAt }
  }

  // Une suppression n'est confirmée que par un événement de suppression ou un
  // scan complet : cette méthode ne sert qu'à ces cas-là.
  removeByPath(folder: string, path: string): string | null {
    const entries = this.data.folders[folder]
    if (!entries) {
      return null
    }
    const removed = entries.find((entry) => entry.path === path)
    if (!removed) {
      return null
    }
    this.data.folders[folder] = entries.filter((entry) => entry !== removed)
    return removed.id ?? null
  }

  // Le renommage dérivé de F4.5 change l'identité sans changer l'œuvre : date
  // et métadonnées suivent le nouveau chemin et le nouvel id. Taille et mtime
  // seront rafraîchis au prochain reconcile, qui reconnaît d'abord le chemin.
  move(folder: string, from: string, to: string, newId: string): void {
    const entries = this.data.folders[folder]
    if (!entries) {
      return
    }
    const moved = entries.find((entry) => entry.path === from)
    if (!moved) {
      return
    }
    if (from === to && moved.id === newId) {
      return
    }
    // Remplacer l'entrée plutôt que la muter : un appelant qui garde la
    // référence d'origine (le watcher, pour annoncer le déplacement au
    // renderer) doit encore pouvoir lire l'ancien identifiant et l'ancien
    // chemin. Sinon il annonce un déplacement de l'œuvre vers elle-même.
    const next = entries.filter((entry) => entry.path !== to || entry === moved)
    const index = next.indexOf(moved)
    next[index] = { ...moved, path: to, id: newId }
    this.data.folders[folder] = next
    save(this.file, this.data)
  }
}
