import type { ImageEntry } from '../../../shared/types'
import { compareText } from './normalize'

export interface FolderOption {
  // Chemin relatif au coffre, segments séparés par « / ».
  value: string
  label: string
  count: number
  depth: number
}

interface FolderNode {
  name: string
  path: string
  count: number
  children: Map<string, FolderNode>
}

// Le renderer ne voit que des chemins relatifs. Les séparateurs sont normalisés
// pour que le filtre et le fil d'Ariane se lisent pareil sur tous les systèmes.
export function normalizeFolderPath(value: string): string {
  return value
    .replaceAll('\\', '/')
    .split('/')
    .filter((segment) => segment !== '')
    .join('/')
}

export function parentFolder(relativePath: string): string {
  const segments = normalizeFolderPath(relativePath).split('/')
  segments.pop()
  return segments.join('/')
}

export function folderSegments(folder: string): string[] {
  return normalizeFolderPath(folder).split('/').filter(Boolean)
}

export function folderBreadcrumb(
  folder: string
): Array<{ name: string; path: string }> {
  const segments = folderSegments(folder)
  return segments.map((name, index) => ({
    name,
    path: segments.slice(0, index + 1).join('/')
  }))
}

// Un dossier sélectionné comprend ses descendants, jamais ses voisins.
export function isInFolder(selected: string, relativePath: string): boolean {
  const folder = parentFolder(relativePath)
  const wanted = normalizeFolderPath(selected)
  return folder === wanted || folder.startsWith(`${wanted}/`)
}

// L'arbre ne montre que les dossiers qui portent au moins une image, et compte
// les œuvres descendantes. Les images à la racine n'apparaissent pas.
export function buildFolderOptions(images: readonly ImageEntry[]): FolderOption[] {
  const roots = new Map<string, FolderNode>()

  for (const image of images) {
    const segments = folderSegments(parentFolder(image.relativePath))
    if (segments.length === 0) {
      continue
    }
    let siblings = roots
    let path = ''
    for (const name of segments) {
      path = path ? `${path}/${name}` : name
      let node = siblings.get(name)
      if (!node) {
        node = { name, path, count: 0, children: new Map() }
        siblings.set(name, node)
      }
      node.count += 1
      siblings = node.children
    }
  }

  const options: FolderOption[] = []

  function walk(nodes: Map<string, FolderNode>, depth: number): void {
    for (const node of [...nodes.values()].sort((a, b) => compareText(a.name, b.name))) {
      options.push({ value: node.path, label: node.name, count: node.count, depth })
      walk(node.children, depth + 1)
    }
  }

  walk(roots, 0)
  return options
}
