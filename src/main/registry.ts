// Correspondance identifiant d'œuvre -> chemin du fichier source.
// Reconstruite à chaque scan : ce n'est qu'un cache en mémoire.
let sources = new Map<string, string>()

export function setRegistry(entries: { id: string; path: string }[]): void {
  sources = new Map(entries.map((entry) => [entry.id, entry.path]))
}

export function getSourcePath(id: string): string | undefined {
  return sources.get(id)
}
