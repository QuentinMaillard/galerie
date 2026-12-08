import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FavoriteCache } from '../src/main/favoriteCache'

let dir: string
let file: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'galerie-favoris-'))
  file = join(dir, 'favorites.json')
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('FavoriteCache', () => {
  it('part d’un cache vide quand le fichier n’existe pas', () => {
    expect(new FavoriteCache(file).ids('/art')).toEqual([])
  })

  it('retient et retire un favori par dossier, puis le relit', () => {
    const cache = new FavoriteCache(file)
    cache.remember('/art', 'a', true)
    cache.remember('/art', 'b', true)
    cache.remember('/art', 'a', false)

    expect(cache.ids('/art')).toEqual(['b'])
    expect(new FavoriteCache(file).ids('/art')).toEqual(['b'])
  })

  it('isole les dossiers', () => {
    const cache = new FavoriteCache(file)
    cache.remember('/art', 'a', true)
    cache.remember('/autre', 'b', true)

    expect(cache.ids('/art')).toEqual(['a'])
    expect(cache.ids('/autre')).toEqual(['b'])
    expect(cache.ids('/inconnu')).toEqual([])
  })

  it('n’écrit pas quand l’état ne change pas', () => {
    const cache = new FavoriteCache(file)
    cache.remember('/art', 'a', true)
    const before = readFileSync(file, 'utf8')

    cache.remember('/art', 'a', true)

    expect(readFileSync(file, 'utf8')).toBe(before)
  })

  it('tolère un cache corrompu sans faire échouer le démarrage', () => {
    writeFileSync(file, '{ pas du json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(new FavoriteCache(file).ids('/art')).toEqual([])
    expect(warn).toHaveBeenCalled()
  })
})
