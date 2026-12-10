import { describe, it, expect, afterEach } from 'vitest'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discoverImageFiles, discoverImageFilesDetailed, stableId } from '../src/main/files'
import { isSupportedImage } from '../src/main/imageFormat'
import { addedAtFromTimes } from '../src/main/dates'
import { toImageEntry } from '../src/main/scanner'
import type { ScannedImage } from '../src/main/scanner'

const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'galerie-test-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('isSupportedImage', () => {
  it('accepte les extensions supportées, sans tenir compte de la casse', () => {
    expect(isSupportedImage('a.jpg')).toBe(true)
    expect(isSupportedImage('a.JPG')).toBe(true)
    expect(isSupportedImage('a.jpeg')).toBe(true)
    expect(isSupportedImage('a.png')).toBe(true)
    expect(isSupportedImage('a.webp')).toBe(true)
    expect(isSupportedImage('a.tiff')).toBe(true)
  })

  it('rejette les autres extensions', () => {
    expect(isSupportedImage('a.gif')).toBe(false)
    expect(isSupportedImage('a.txt')).toBe(false)
    expect(isSupportedImage('a')).toBe(false)
  })
})

describe('discoverImageFiles', () => {
  it('trouve récursivement les images et ignore le reste, dans un ordre stable', async () => {
    const dir = tempDir()
    mkdirSync(join(dir, 'sub'))
    mkdirSync(join(dir, '.secret'))
    writeFileSync(join(dir, 'one.jpg'), 'x')
    writeFileSync(join(dir, 'two.PNG'), 'x')
    writeFileSync(join(dir, 'sub', 'three.webp'), 'x')
    writeFileSync(join(dir, '.secret', 'hidden.jpg'), 'x')
    writeFileSync(join(dir, 'ignore.txt'), 'x')

    const files = await discoverImageFiles(dir)

    expect(files.map((file) => file.slice(dir.length + 1))).toEqual([
      'one.jpg',
      'sub/three.webp',
      'two.PNG'
    ])
  })

  it('signale une racine illisible au lieu de la faire passer pour vide', async () => {
    await expect(discoverImageFiles('/chemin/qui/n/existe/pas')).rejects.toThrow()
  })

  it('marque un scan réussi comme complet', async () => {
    const dir = tempDir()
    writeFileSync(join(dir, 'one.jpg'), 'x')

    await expect(discoverImageFilesDetailed(dir)).resolves.toMatchObject({ complete: true })
  })
})

describe('stableId', () => {
  it('dépend du seul chemin relatif', () => {
    const id = stableId('salle/one.jpg')
    expect(stableId('salle/one.jpg')).toBe(id)
    expect(stableId('salle/two.jpg')).not.toBe(id)
    expect(stableId('one.jpg')).not.toBe(id)
    expect(id).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('addedAtFromTimes', () => {
  it('préfère la date de création du fichier', () => {
    expect(addedAtFromTimes(1_700_000_000_000, 1_800_000_000_000, 1_900_000_000_000)).toBe(
      1_700_000_000_000
    )
  })

  it('retombe sur la date de modification sans birthtime', () => {
    expect(addedAtFromTimes(0, 1_800_000_000_000, 1_900_000_000_000)).toBe(1_800_000_000_000)
  })

  it('ne laisse pas une date système future dépasser la première détection', () => {
    expect(addedAtFromTimes(2_000_000_000_000, 0, 1_900_000_000_000)).toBe(1_900_000_000_000)
  })
})

describe('toImageEntry', () => {
  it('retire le chemin avant l’IPC et conserve le chemin relatif', () => {
    const scanned: ScannedImage = {
      id: 'a'.repeat(64),
      path: '/art/salle/one.jpg',
      name: 'one',
      relativePath: 'salle/one.jpg',
      width: 800,
      height: 600,
      thumbUrl: `thumb://${'a'.repeat(64)}`,
      fullUrl: `image://${'a'.repeat(64)}`,
      addedAt: 1_700_000_000_000,
      size: 1234,
      mtimeMs: 1_700_000_000_000,
      birthtimeMs: 1_700_000_000_000
    }
    const { path: _path, size: _size, mtimeMs: _mtime, birthtimeMs: _birth, ...expected } =
      scanned

    const entry = toImageEntry(scanned)

    expect(entry).not.toHaveProperty('path')
    expect(entry.relativePath).toBe('salle/one.jpg')
    expect(entry).toEqual(expected)
  })
})
