import { describe, it, expect } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discoverImageFiles, stableId } from '../src/main/files'
import { isSupportedImage } from '../src/main/imageFormat'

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
    const dir = mkdtempSync(join(tmpdir(), 'galerie-test-'))
    mkdirSync(join(dir, 'sub'))
    writeFileSync(join(dir, 'one.jpg'), 'x')
    writeFileSync(join(dir, 'two.PNG'), 'x')
    writeFileSync(join(dir, 'sub', 'three.webp'), 'x')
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
