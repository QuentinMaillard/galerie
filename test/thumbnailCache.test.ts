import { describe, it, expect } from 'vitest'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { prepareCacheDir } from '../src/main/thumbnailCache'

function cacheMarker(dir: string): string {
  return readFileSync(join(dir, '.spec'), 'utf8')
}

describe('prepareCacheDir', () => {
  it('crée le dossier et sa marque de spécification', () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-cache-'))
    const cache = join(dir, 'thumbnails')

    prepareCacheDir(cache, 'spec-a')

    expect(existsSync(join(cache, '.spec'))).toBe(true)
    expect(cacheMarker(cache)).toBe('spec-a')
  })

  it('purge les vignettes d’une spécification précédente', () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-cache-'))
    const cache = join(dir, 'thumbnails')
    prepareCacheDir(cache, 'spec-a')
    writeFileSync(join(cache, 'vignette.jpg'), 'ancienne')

    prepareCacheDir(cache, 'spec-b')

    expect(existsSync(join(cache, 'vignette.jpg'))).toBe(false)
    expect(cacheMarker(cache)).toBe('spec-b')
  })

  it('conserve les vignettes quand la spécification est inchangée', () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-cache-'))
    const cache = join(dir, 'thumbnails')
    prepareCacheDir(cache, 'spec-a')
    writeFileSync(join(cache, 'vignette.jpg'), 'valide')

    prepareCacheDir(cache, 'spec-a')

    expect(existsSync(join(cache, 'vignette.jpg'))).toBe(true)
  })
})
