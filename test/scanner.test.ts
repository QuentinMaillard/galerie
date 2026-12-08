import { describe, it, expect } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isSupportedImage, discoverImageFiles, stableId } from '../src/main/files'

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
  it('trouve récursivement les images et ignore le reste', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-test-'))
    mkdirSync(join(dir, 'sub'))
    writeFileSync(join(dir, 'one.jpg'), 'x')
    writeFileSync(join(dir, 'two.PNG'), 'x')
    writeFileSync(join(dir, 'sub', 'three.webp'), 'x')
    writeFileSync(join(dir, 'ignore.txt'), 'x')

    const files = await discoverImageFiles(dir)
    const names = files.map((f) => f.split('/').pop()).sort()
    expect(names).toEqual(['one.jpg', 'three.webp', 'two.PNG'])
  })
})

describe('stableId', () => {
  it('est stable et varie selon chemin/taille/mtime', () => {
    const a = stableId('/a.jpg', 10, 100)
    expect(stableId('/a.jpg', 10, 100)).toBe(a)
    expect(stableId('/a.jpg', 11, 100)).not.toBe(a)
    expect(stableId('/b.jpg', 10, 100)).not.toBe(a)
    expect(stableId('/a.jpg', 10, 101)).not.toBe(a)
  })
})
