import { statSync } from 'node:fs'
import { relative } from 'node:path'
import chokidar from 'chokidar'
import { isSupportedImage } from './imageFormat'
import { hasHiddenDirectory } from './files'

export interface LibraryWatcherHandlers {
  // Un ajout ou une modification externe : le fichier est stable sur le disque.
  upsert(path: string, kind: 'add' | 'change'): void | Promise<void>
  // Le fichier n'existe plus. `unlink` est différé pour laisser un éventuel
  // déplacement se faire reconnaître par son empreinte.
  remove(path: string): void | Promise<void>
  // La racine a disparu (disque débranché, volume réseau absent). La galerie
  // ne doit pas être vidée pour autant.
  unavailable?(): void
  // La racine est revenue : un scan complet doit la remettre à jour.
  available?(): void
}

export interface LibraryWatcher {
  // Résolue quand le parcours initial est terminé : les fichiers déjà présents
  // sont alors connus, seuls les vrais changements seront signalés.
  ready: Promise<void>
  close(): Promise<void>
}

// Les rafales d'écriture d'un même fichier (copie, exiftool, éditeur) ne doivent
// produire qu'un seul traitement. Un délai court après le dernier événement
// suffit ; chokidar attend déjà la stabilisation de la taille.
const UPSERT_DELAY_MS = 150
const UNLINK_DELAY_MS = 300
const RETRY_DELAY_MS = 500

export function watchLibrary(
  folder: string,
  handlers: LibraryWatcherHandlers
): LibraryWatcher {
  const watcher = chokidar.watch(folder, {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 50 }
  })

  let closed = false
  const retries = new Set<ReturnType<typeof setTimeout>>()

  // Un volume débranché ne doit pas effacer la galerie : on signale l'absence
  // et on guette le retour du dossier. Chokidar peut rester bloqué sur une
  // racine disparue ; le redémarrage de la surveillance est décidé par le
  // processus principal après le rescan.
  let missing = false
  let recovery: ReturnType<typeof setInterval> | null = null

  function folderIsAvailable(): boolean {
    try {
      return statSync(folder).isDirectory()
    } catch {
      return false
    }
  }

  function markMissing(): void {
    if (missing || closed) {
      return
    }
    missing = true
    handlers.unavailable?.()
    recovery = setInterval(() => {
      if (!closed && folderIsAvailable()) {
        missing = false
        if (recovery) {
          clearInterval(recovery)
          recovery = null
        }
        handlers.available?.()
      }
    }, 2000)
    recovery.unref()
  }

  function run(task: () => void | Promise<void>, attempt = 0): void {
    if (closed) {
      return
    }
    const failed = (error: unknown): void => {
      // Un fichier encore verrouillé par l'outil qui vient de l'écrire mérite
      // une seconde chance ; au-delà, l'événement est perdu et signalé.
      if (attempt === 0) {
        const timer = setTimeout(() => {
          retries.delete(timer)
          run(task, 1)
        }, RETRY_DELAY_MS)
        retries.add(timer)
        return
      }
      console.warn('Événement de dossier non traité', error)
    }
    try {
      void Promise.resolve(task()).catch(failed)
    } catch (error) {
      failed(error)
    }
  }

  const upserts = new Map<string, ReturnType<typeof setTimeout>>()
  const removals = new Map<string, ReturnType<typeof setTimeout>>()
  // Un `add` suivi d'un `change` reste un ajout : le fichier n'était pas connu
  // avant la rafale.
  const upsertKinds = new Map<string, 'add' | 'change'>()

  function scheduleUpsert(path: string, kind: 'add' | 'change'): void {
    const removal = removals.get(path)
    if (removal) {
      clearTimeout(removal)
      removals.delete(path)
    }
    const pending = upserts.get(path)
    if (pending) {
      clearTimeout(pending)
    }
    if (kind === 'add' || !upsertKinds.has(path)) {
      upsertKinds.set(path, kind)
    }
    upserts.set(
      path,
      setTimeout(() => {
        const currentKind = upsertKinds.get(path) ?? kind
        upserts.delete(path)
        upsertKinds.delete(path)
        run(() => handlers.upsert(path, currentKind))
      }, UPSERT_DELAY_MS)
    )
  }

  function scheduleRemove(path: string): void {
    const pending = upserts.get(path)
    if (pending) {
      clearTimeout(pending)
      upserts.delete(path)
    }
    const previous = removals.get(path)
    if (previous) {
      clearTimeout(previous)
    }
    removals.set(
      path,
      setTimeout(() => {
        removals.delete(path)
        run(() => handlers.remove(path))
      }, UNLINK_DELAY_MS)
    )
  }

  function isHiddenImage(path: string): boolean {
    return hasHiddenDirectory(relative(folder, path))
  }

  watcher.on('add', (path) => {
    if (isSupportedImage(path) && !isHiddenImage(path)) {
      scheduleUpsert(path, 'add')
    }
  })
  watcher.on('change', (path) => {
    if (isSupportedImage(path) && !isHiddenImage(path)) {
      scheduleUpsert(path, 'change')
    }
  })
  watcher.on('unlink', (path) => {
    if (isSupportedImage(path) && !isHiddenImage(path)) {
      scheduleRemove(path)
    }
  })
  watcher.on('unlinkDir', (path) => {
    if (path === folder) {
      markMissing()
    }
  })
  watcher.on('error', (error) => {
    // Une erreur sur un sous-dossier ne vaut pas disparition de la racine.
    if (!folderIsAvailable()) {
      markMissing()
      return
    }
    // Un dossier devenu inaccessible ne doit pas arrêter la surveillance ni
    // faire disparaître les œuvres déjà affichées.
    console.warn(`Surveillance du dossier interrompue : ${folder}`, error)
  })

  return {
    ready: new Promise<void>((resolve) => {
      watcher.once('ready', () => resolve())
    }),
    async close(): Promise<void> {
      closed = true
      if (recovery) {
        clearInterval(recovery)
        recovery = null
      }
      for (const timer of retries) {
        clearTimeout(timer)
      }
      retries.clear()
      for (const timer of upserts.values()) {
        clearTimeout(timer)
      }
      for (const timer of removals.values()) {
        clearTimeout(timer)
      }
      upserts.clear()
      removals.clear()
      upsertKinds.clear()
      await watcher.close()
    }
  }
}
