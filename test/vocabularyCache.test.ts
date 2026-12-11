import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VocabularyCache } from '../src/main/vocabularyCache'

let dir: string
let file: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'galerie-vocabulaire-'))
  file = join(dir, 'vocabulary.json')
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('VocabularyCache', () => {
  it('part vide quand le fichier n’existe pas', () => {
    expect(new VocabularyCache(file).get('/art')).toEqual({
      artists: [],
      fields: {},
      tags: []
    })
  })

  it('fusionne les valeurs sans doublon, insensible à la casse, et les relit', () => {
    const cache = new VocabularyCache(file)
    cache.remember('/art', {
      artist: 'Zorn',
      fields: {
        type: ['Gravure', 'Peinture'],
        mouvement: ['Portrait', 'Baroque']
      },
      tags: ['Mer', 'nuit']
    })
    cache.remember('/art', {
      artist: 'zorn',
      fields: {
        type: ['gravure', 'Aquarelle'],
        mouvement: ['portrait', 'Cubisme']
      },
      tags: ['mer', 'Orage']
    })

    const expected = {
      artists: ['Zorn'],
      fields: {
        type: ['Gravure', 'Peinture', 'Aquarelle'],
        mouvement: ['Portrait', 'Baroque', 'Cubisme']
      },
      tags: ['Mer', 'nuit', 'Orage']
    }
    expect(cache.get('/art')).toEqual(expected)
    expect(new VocabularyCache(file).get('/art')).toEqual(expected)
  })

  it('ignore les anciennes listes types et mouvements du cache', () => {
    writeFileSync(
      file,
      JSON.stringify({
        '/art': { artists: [], types: ['Ancien'], movements: ['Baroque'], tags: [], warmed: false }
      })
    )

    expect(new VocabularyCache(file).get('/art')).toEqual({
      artists: [],
      fields: {},
      tags: []
    })
  })

  it('isole les dossiers', () => {
    const cache = new VocabularyCache(file)
    cache.remember('/art', { tags: ['mer'] })
    cache.remember('/autre', { tags: ['nuit'] })

    expect(cache.get('/art').tags).toEqual(['mer'])
    expect(cache.get('/autre').tags).toEqual(['nuit'])
  })

  it('ignore les valeurs vides', () => {
    const cache = new VocabularyCache(file)
    cache.remember('/art', {
      artist: '  ',
      fields: { type: ['', '  '], mouvement: [] },
      tags: ['', '  ']
    })

    expect(cache.get('/art')).toEqual({
      artists: [],
      fields: {},
      tags: []
    })
  })

  it('mémorise le passage de construction et ne réécrit pas inutilement', () => {
    const cache = new VocabularyCache(file)
    cache.remember('/art', { tags: ['mer'] })
    const before = readFileSync(file, 'utf8')

    cache.remember('/art', { tags: ['mer'] })
    expect(readFileSync(file, 'utf8')).toBe(before)

    expect(cache.warmed('/art')).toBe(false)
    cache.markWarmed('/art')
    expect(cache.warmed('/art')).toBe(true)
    expect(new VocabularyCache(file).warmed('/art')).toBe(true)
  })

  it('regroupe les écritures quand persist vaut faux, puis flush les dépose', () => {
    const cache = new VocabularyCache(file)
    cache.remember('/art', { tags: ['mer'] }, false)

    expect(existsSync(file)).toBe(false)
    expect(cache.get('/art').tags).toEqual(['mer'])

    cache.flush()
    expect(new VocabularyCache(file).get('/art').tags).toEqual(['mer'])
  })

  it('tolère un cache corrompu sans faire échouer le démarrage', () => {
    writeFileSync(file, '{ pas du json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(new VocabularyCache(file).get('/art')).toEqual({
      artists: [],
      fields: {},
      tags: []
    })
    expect(warn).toHaveBeenCalled()
  })
})
