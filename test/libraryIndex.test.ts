import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LibraryIndex } from '../src/main/libraryIndex'

let dir: string
let file: string
const folder = '/art'

function entry(path: string, overrides: Partial<Parameters<LibraryIndex['reconcile']>[1][number]> = {}) {
  return {
    path,
    size: 1000,
    mtimeMs: 1_800_000_000_000,
    birthtimeMs: 1_700_000_000_000,
    ...overrides
  }
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'galerie-index-'))
  file = join(dir, 'index.json')
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('LibraryIndex', () => {
  it('date un nouveau fichier avec sa date de création', () => {
    const dates = new LibraryIndex(file).reconcile(folder, [entry('/art/a.jpg')])

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('conserve la première détection quand le même chemin revient', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    const dates = index.reconcile(
      folder,
      [entry('/art/a.jpg', { birthtimeMs: 1_950_000_000_000, mtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('suit un fichier déplacé grâce à sa taille et son mtime', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/salle/a.jpg')])
    const dates = index.reconcile(
      folder,
      [entry('/art/autre/a.jpg', { birthtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )

    expect(dates.get('/art/autre/a.jpg')).toBe(1_700_000_000_000)
    expect(dates.size).toBe(1)
  })

  it('ne confond pas deux fichiers de même taille et même mtime', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg')])

    const dates = index.reconcile(
      folder,
      [
        entry('/art/x.jpg', { birthtimeMs: 1_950_000_000_000 }),
        entry('/art/y.jpg', { birthtimeMs: 1_950_000_000_000 })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/x.jpg')).toBe(1_950_000_000_000)
    expect(dates.get('/art/y.jpg')).toBe(1_950_000_000_000)
  })

  it('ne laisse pas un fichier déplacé voler la date du fichier resté au même chemin', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg')])

    const dates = index.reconcile(
      folder,
      [
        entry('/art/a.jpg'),
        entry('/art/b.jpg'),
        entry('/art/c.jpg', { birthtimeMs: 1_950_000_000_000 })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
    expect(dates.get('/art/b.jpg')).toBe(1_700_000_000_000)
    expect(dates.get('/art/c.jpg')).toBe(1_950_000_000_000)
  })

  it('utilise la première détection si la date système est future', () => {
    const dates = new LibraryIndex(file).reconcile(
      folder,
      [entry('/art/a.jpg', { birthtimeMs: 2_000_000_000_000 })],
      1_900_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_900_000_000_000)
  })

  it('relit l’index au démarrage suivant', () => {
    new LibraryIndex(file).reconcile(folder, [entry('/art/a.jpg')])
    const dates = new LibraryIndex(file).reconcile(
      folder,
      [entry('/art/a.jpg', { birthtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('isole les dossiers', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    const dates = index.reconcile('/autre', [entry('/autre/a.jpg')], 1_960_000_000_000)

    expect(dates.get('/autre/a.jpg')).toBe(1_700_000_000_000)
  })

  it('tolère un index corrompu sans échouer', () => {
    writeFileSync(file, '{ pas du json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const dates = new LibraryIndex(file).reconcile(folder, [entry('/art/a.jpg')])

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
    expect(warn).toHaveBeenCalled()
  })

  it('prune les fichiers disparus', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg', { size: 2000 })])
    const dates = index.reconcile(folder, [entry('/art/a.jpg')])

    expect(dates.size).toBe(1)
    const reloaded = new LibraryIndex(file).reconcile(
      folder,
      [entry('/art/b.jpg', { size: 2000, birthtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )
    expect(reloaded.get('/art/b.jpg')).toBe(1_950_000_000_000)
  })

  it('conserve la date au même chemin quand la taille change', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    const dates = index.reconcile(
      folder,
      [
        entry('/art/a.jpg', {
          size: 2000,
          birthtimeMs: 1_950_000_000_000,
          mtimeMs: 1_950_000_000_000
        })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('suit un renommage sans perdre la date, même si la taille change', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/ancien.jpg')])
    index.move(folder, '/art/ancien.jpg', '/art/nouveau.jpg')

    const dates = new LibraryIndex(file).reconcile(
      folder,
      [
        entry('/art/nouveau.jpg', {
          size: 1200,
          mtimeMs: 1_900_000_000_000,
          birthtimeMs: 1_950_000_000_000
        })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/nouveau.jpg')).toBe(1_700_000_000_000)
    expect(dates.size).toBe(1)
  })

  it('ignore un renommage dont le chemin source est inconnu', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])

    expect(() => index.move(folder, '/art/inconnu.jpg', '/art/nouveau.jpg')).not.toThrow()
    const dates = index.reconcile(folder, [entry('/art/a.jpg')])
    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })
})
