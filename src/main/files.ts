import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { isSupportedImage } from './imageFormat'

export interface ImageDiscovery {
  files: string[]
  // Faux dès qu'un sous-dossier n'a pas pu être parcouru : les fichiers absents
  // du résultat ne doivent alors pas être confondus avec des suppressions.
  complete: boolean
}

export async function discoverImageFilesDetailed(root: string): Promise<ImageDiscovery> {
  const results: string[] = []
  let complete = true

  async function walk(dir: string, isRoot: boolean): Promise<void> {
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch (error) {
      // Un sous-dossier illisible ne doit pas priver de tout le reste ; la
      // racine, elle, est une erreur : on ne peut pas faire croire à un dossier
      // vide.
      if (isRoot) {
        throw error
      }
      complete = false
      console.warn(`Sous-dossier ignoré (illisible) : ${dir}`, error)
      return
    }
    for (const entry of entries) {
      if (entry.isDirectory() && entry.name.startsWith('.')) {
        // Un dossier caché n'appartient pas à la collection : il n'est ni
        // scanné ni proposé dans le filtre des lieux.
        continue
      }
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        await walk(full, false)
      } else if (entry.isFile() && isSupportedImage(entry.name)) {
        results.push(full)
      }
    }
  }

  await walk(root, true)
  // Ordre stable : le parcours d'une série ne doit pas changer d'un lancement
  // à l'autre.
  return { files: results.sort((a, b) => a.localeCompare(b)), complete }
}

export async function discoverImageFiles(root: string): Promise<string[]> {
  return (await discoverImageFilesDetailed(root)).files
}

// Un chemin relatif passe-t-il par un dossier caché ? Sert au watcher, qui doit
// appliquer la même règle que le scan initial.
export function hasHiddenDirectory(relativePath: string): boolean {
  const segments = relativePath.split(/[\\/]/)
  return segments.slice(0, -1).some((segment) => segment.startsWith('.'))
}

// L'identité d'une œuvre ne dépend que de son chemin relatif à la racine : ni
// la taille ni mtime, qu'une écriture de métadonnées modifie sans changer
// l'œuvre. Un renommage change l'identité : l'application ne le fait que pour
// le nom dérivé de F4.5, et met alors l'index à jour.
export function stableId(relativePath: string): string {
  return createHash('sha256').update(relativePath).digest('hex')
}
