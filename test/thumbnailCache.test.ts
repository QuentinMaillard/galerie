import { describe, it, expect, afterEach } from 'vitest'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { prepareCacheDir, thumbnailCacheKey, clearCacheDir } from '../src/main/thumbnailCache'

const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'galerie-cache-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

function cacheMarker(dir: string): string {
  return readFileSync(join(dir, '.spec'), 'utf8')
}

describe('prepareCacheDir', () => {
  it('crée le dossier et sa marque de spécification', () => {
    const dir = tempDir()
    const cache = join(dir, 'thumbnails')

    prepareCacheDir(cache, 'spec-a')

    expect(existsSync(join(cache, '.spec'))).toBe(true)
    expect(cacheMarker(cache)).toBe('spec-a')
  })

  it('purge les vignettes d’une spécification précédente', () => {
    const dir = tempDir()
    const cache = join(dir, 'thumbnails')
    prepareCacheDir(cache, 'spec-a')
    writeFileSync(join(cache, 'vignette.jpg'), 'ancienne')

    prepareCacheDir(cache, 'spec-b')

    expect(existsSync(join(cache, 'vignette.jpg'))).toBe(false)
    expect(cacheMarker(cache)).toBe('spec-b')
  })

  it('conserve les vignettes quand la spécification est inchangée', () => {
    const dir = tempDir()
    const cache = join(dir, 'thumbnails')
    prepareCacheDir(cache, 'spec-a')
    writeFileSync(join(cache, 'vignette.jpg'), 'valide')

    prepareCacheDir(cache, 'spec-a')

    expect(existsSync(join(cache, 'vignette.jpg'))).toBe(true)
  })
})

describe('clearCacheDir', () => {
  it('vide les vignettes et laisse un dossier prêt à recevoir', () => {
    const dir = tempDir()
    const cache = join(dir, 'thumbnails')
    prepareCacheDir(cache, 'spec-a')
    writeFileSync(join(cache, 'vignette.jpg'), 'ancienne')

    clearCacheDir(cache)

    expect(existsSync(join(cache, 'vignette.jpg'))).toBe(false)
    expect(existsSync(join(cache, '.spec'))).toBe(false)
    prepareCacheDir(cache, 'spec-a')
    expect(cacheMarker(cache)).toBe('spec-a')
  })

  it('crée le dossier quand il n’existe pas', () => {
    const cache = join(tempDir(), 'thumbnails')

    clearCacheDir(cache)

    expect(existsSync(cache)).toBe(true)
  })
})

describe('thumbnailCacheKey', () => {
  it('suit le chemin, la taille et mtime du fichier source', () => {
    const key = thumbnailCacheKey('/art/one.jpg', 10, 100)
    expect(thumbnailCacheKey('/art/one.jpg', 10, 100)).toBe(key)
    expect(thumbnailCacheKey('/art/two.jpg', 10, 100)).not.toBe(key)
    expect(thumbnailCacheKey('/art/one.jpg', 11, 100)).not.toBe(key)
    expect(thumbnailCacheKey('/art/one.jpg', 10, 101)).not.toBe(key)
    expect(key).toMatch(/^[0-9a-f]{64}$/)
  })
})
