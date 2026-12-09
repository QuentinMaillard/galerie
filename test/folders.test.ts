import { describe, it, expect } from 'vitest'
import type { ImageEntry } from '../src/shared/types'
import {
  buildFolderOptions,
  folderBreadcrumb,
  folderSegments,
  isInFolder,
  normalizeFolderPath,
  parentFolder
} from '../src/renderer/src/library/folders'

function image(relativePath: string): ImageEntry {
  return {
    id: relativePath,
    name: relativePath,
    relativePath,
    width: 100,
    height: 100,
    thumbUrl: `thumb://${relativePath}`,
    fullUrl: `image://${relativePath}`,
    addedAt: 1
  }
}

describe('normalizeFolderPath', () => {
  it('uniformise les séparateurs et retire les segments vides', () => {
    expect(normalizeFolderPath('Impressionnisme\\Monet\\')).toBe(
      'Impressionnisme/Monet'
    )
    expect(normalizeFolderPath('/Monet//Etudes/')).toBe('Monet/Etudes')
  })
})

describe('parentFolder', () => {
  it('rend le dossier qui contient le fichier', () => {
    expect(parentFolder('Impressionnisme/Monet/a.jpg')).toBe(
      'Impressionnisme/Monet'
    )
    expect(parentFolder('a.jpg')).toBe('')
  })
})

describe('folderSegments', () => {
  it('découpe un chemin en segments', () => {
    expect(folderSegments('Impressionnisme/Monet')).toEqual([
      'Impressionnisme',
      'Monet'
    ])
    expect(folderSegments('')).toEqual([])
  })
})

describe('folderBreadcrumb', () => {
  it('accumule les chemins de chaque segment', () => {
    expect(folderBreadcrumb('Impressionnisme/Monet')).toEqual([
      { name: 'Impressionnisme', path: 'Impressionnisme' },
      { name: 'Monet', path: 'Impressionnisme/Monet' }
    ])
  })
})

describe('isInFolder', () => {
  it('comprend le dossier et ses descendants, pas ses voisins', () => {
    expect(isInFolder('Impressionnisme', 'Impressionnisme/Monet/a.jpg')).toBe(
      true
    )
    expect(isInFolder('Impressionnisme/Monet', 'Impressionnisme/Monet/a.jpg')).toBe(
      true
    )
    expect(isInFolder('Impressionnisme', 'Impressionnisme/Renoir/a.jpg')).toBe(
      true
    )
    expect(isInFolder('Monet', 'Impressionnisme/Monet/a.jpg')).toBe(false)
    expect(isInFolder('Impressionnisme', 'a.jpg')).toBe(false)
  })
})

describe('buildFolderOptions', () => {
  it('construit un arbre alphabétique, compte les descendants et ignore la racine', () => {
    const options = buildFolderOptions([
      image('Impressionnisme/Monet/a.jpg'),
      image('Impressionnisme/Monet/b.jpg'),
      image('Impressionnisme/Renoir/c.jpg'),
      image('Racine.jpg')
    ])

    expect(options).toEqual([
      { value: 'Impressionnisme', label: 'Impressionnisme', count: 3, depth: 0 },
      { value: 'Impressionnisme/Monet', label: 'Monet', count: 2, depth: 1 },
      { value: 'Impressionnisme/Renoir', label: 'Renoir', count: 1, depth: 1 }
    ])
  })

  it('ne crée pas de dossier pour une collection à la racine', () => {
    expect(buildFolderOptions([image('a.jpg')])).toEqual([])
  })
})
