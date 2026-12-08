import type { ImageMetadata } from '../shared/types'
import type { VocabularyCache } from './vocabularyCache'

export interface VocabularyWarmupDeps {
  read: (file: string) => Promise<ImageMetadata>
  cache: VocabularyCache
}

// L'autocomplétion doit connaître l'existant, pas seulement les œuvres déjà
// ouvertes. On lit donc chaque fichier une fois, en tâche de fond et avec une
// concurrence faible : le premier rendu n'attend jamais ce passage.
const WARMUP_CONCURRENCY = 2

export async function warmVocabulary(
  folder: string,
  entries: readonly { path: string }[],
  deps: VocabularyWarmupDeps
): Promise<void> {
  if (deps.cache.warmed(folder)) {
    return
  }

  let next = 0
  const workers = Array.from({ length: WARMUP_CONCURRENCY }, async () => {
    while (next < entries.length) {
      const entry = entries[next++]
      try {
        const metadata = await deps.read(entry.path)
        deps.cache.remember(folder, metadata)
      } catch (error) {
        // Un fichier illisible ne doit pas bloquer l'autocomplétion des autres.
        console.warn(`Métadonnées non indexées pour l’autocomplétion : ${entry.path}`, error)
      }
    }
  })

  await Promise.all(workers)
  deps.cache.markWarmed(folder)
}
