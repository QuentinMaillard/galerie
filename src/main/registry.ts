// Correspondance identifiant d'œuvre -> chemin du fichier source.
// Reconstruite à chaque scan : ce n'est qu'un cache en mémoire.
let sources = new Map<string, string>()

export function setRegistry(entries: { id: string; path: string }[]): void {
  sources = new Map(entries.map((entry) => [entry.id, entry.path]))
}

export function getSourcePath(id: string): string | undefined {
  return sources.get(id)
}

// La surveillance ajoute et retire des œuvres sans refaire un scan complet.
export function registerSource(id: string, path: string): void {
  sources.set(id, path)
}

export function unregisterSource(id: string): void {
  sources.delete(id)
}

// Le fichier vient d'être renommé : son identifiant dérivé du chemin change.
// L'ancien id ne doit plus résoudre, sous peine de servir un chemin disparu.
export function replaceSource(oldId: string, newId: string, path: string): void {
  sources.delete(oldId)
  sources.set(newId, path)
}

// Un identifiant est un sha256 hexadécimal : le refuser tôt évite de toucher
// au disque pour une URL fantaisiste.
const ID_PATTERN = /^[0-9a-f]{64}$/

export function isValidImageId(id: string): boolean {
  return ID_PATTERN.test(id)
}
