import type { ImageMetadata } from '../shared/types'
import type { IndexedFile, LibraryIndex } from './libraryIndex'
import type { VocabularyCache } from './vocabularyCache'

export interface BackfilledEntry {
  metadata: ImageMetadata
  // Empreinte relue après une éventuelle écriture : l'index ne doit pas
  // conserver une taille périmée.
  file: IndexedFile
}

export interface CatalogWarmupDeps {
  read: (file: string) => Promise<ImageMetadata>
  // Complète les champs absents depuis le nom de fichier. Absent, le warmup se
  // contente de lire. Ne doit pas jeter : un fichier en lecture seule reste
  // catalogueable.
  backfill?: (file: IndexedFile, current: ImageMetadata) => Promise<BackfilledEntry>
  index: Pick<
    LibraryIndex,
    'missingMetadata' | 'rememberMetadataBatch' | 'flush' | 'metadataMap' | 'refreshFile'
  >
  vocabulary: Pick<VocabularyCache, 'warmed' | 'remember' | 'flush' | 'markWarmed'>
  onProgress?: (entries: Array<{ id: string; metadata: ImageMetadata }>) => void
}

// L'autocomplétion et le catalogue doivent connaître l'existant, pas seulement
// les œuvres déjà ouvertes. On lit donc chaque fichier une fois, en tâche de
// fond et avec une concurrence faible : le premier rendu n'attend jamais ce
// passage.
const WARMUP_CONCURRENCY = 2
// Le JSON de l'index est réécrit en entier : on regroupe les écritures pour ne
// pas le payer à chaque fichier.
const FLUSH_BATCH = 50

export async function warmCatalog(
  folder: string,
  entries: readonly IndexedFile[],
  deps: CatalogWarmupDeps,
  signal?: AbortSignal
): Promise<void> {
  const missing = deps.index.missingMetadata(folder, entries)

  // Un vocabulaire perdu se reconstruit depuis le catalogue déjà en cache,
  // même s'il reste des fichiers à lire : sinon leurs valeurs ne seraient
  // jamais réinjectées avant `markWarmed`.
  if (!deps.vocabulary.warmed(folder)) {
    const known = [...deps.index.metadataMap(folder).values()]
    if (known.length > 0) {
      for (const metadata of known) {
        deps.vocabulary.remember(folder, metadata, false)
      }
      deps.vocabulary.flush()
    }
  }

  if (missing.length === 0) {
    deps.vocabulary.markWarmed(folder)
    return
  }

  let next = 0
  let sinceFlush = 0
  let pending: Array<{ id: string; path: string; metadata: ImageMetadata }> = []
  let records: Array<{ file: IndexedFile; metadata: ImageMetadata }> = []

  const emit = (): void => {
    if (pending.length === 0) {
      return
    }
    const batch = pending
    pending = []
    try {
      deps.onProgress?.(batch.map(({ id, metadata }) => ({ id, metadata })))
    } catch (error) {
      // Un auditeur défaillant ne doit pas interrompre l'indexation.
      console.warn('Progression du catalogue non transmise', error)
    }
  }

  const flush = (): void => {
    if (records.length > 0) {
      const accepted = deps.index.rememberMetadataBatch(folder, records)
      records = []
      // Une entrée périmée par une écriture concurrente n'est pas diffusée :
      // le renderer recevra l'état frais par l'écriture elle-même.
      pending = pending.filter((entry) => accepted.has(entry.path))
      deps.index.flush()
      deps.vocabulary.flush()
    }
    emit()
  }

  const aborted = (): boolean => signal?.aborted === true

  const workers = Array.from({ length: WARMUP_CONCURRENCY }, async () => {
    while (next < missing.length) {
      if (aborted()) {
        return
      }
      const file = missing[next++]
      try {
        let metadata = await deps.read(file.path)
        if (aborted()) {
          return
        }
        // Chaque œuvre lue est aussi complétée depuis son nom : le catalogue et
        // la légende de survol ne dépendent plus de l'ouverture d'une œuvre.
        let indexed = file
        if (deps.backfill) {
          try {
            const backfilled = await deps.backfill(file, metadata)
            metadata = backfilled.metadata
            indexed = backfilled.file
          } catch (error) {
            // Une écriture refusée ne doit pas empêcher d'indexer l'état lu.
            console.warn(`Métadonnées non complétées : ${file.path}`, error)
          }
        }
        if (aborted()) {
          return
        }
        // L'écriture a changé l'empreinte : on la reporte avant le lot, sinon
        // la garde anti-périmé rejetterait notre propre lecture.
        if (indexed !== file) {
          deps.index.refreshFile(folder, indexed, metadata.favorite)
        }
        records.push({ file: indexed, metadata })
        deps.vocabulary.remember(folder, metadata, false)
        pending.push({ id: indexed.id, path: indexed.path, metadata })
        sinceFlush += 1
        if (sinceFlush >= FLUSH_BATCH) {
          sinceFlush = 0
          flush()
        }
      } catch (error) {
        // Un fichier illisible ne doit pas bloquer l'indexation des autres.
        console.warn(`Métadonnées non indexées : ${file.path}`, error)
      }
    }
  })

  await Promise.all(workers)
  flush()
  if (aborted()) {
    return
  }
  deps.vocabulary.markWarmed(folder)
}
