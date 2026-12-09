import { mkdirSync, mkdtempSync, rmSync, writeFileSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchLibrary } from '../src/main/libraryWatcher'

const watchers: Array<{ close(): Promise<void> }> = []

afterEach(async () => {
  await Promise.all(watchers.map((watcher) => watcher.close()))
  watchers.length = 0
  vi.restoreAllMocks()
})

describe('watchLibrary', () => {
  it('signale un ajout puis une suppression d’image', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-watch-'))
    const file = join(dir, 'oeuvre.jpg')
    const added: string[] = []
    const removed: string[] = []

    const watcher = watchLibrary(dir, {
      upsert: (path) => {
        added.push(path)
      },
      remove: (path) => {
        removed.push(path)
      }
    })
    watchers.push(watcher)
    await watcher.ready

    writeFileSync(file, 'contenu')
    await vi.waitFor(() => expect(added).toContain(file), { timeout: 4000 })

    unlinkSync(file)
    await vi.waitFor(() => expect(removed).toContain(file), { timeout: 4000 })

    rmSync(dir, { recursive: true, force: true })
  })

  it('ignore les fichiers non pris en charge', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-watch-'))
    const added: string[] = []

    const watcher = watchLibrary(dir, {
      upsert: (path) => {
        added.push(path)
      },
      remove: () => {}
    })
    watchers.push(watcher)
    await watcher.ready

    writeFileSync(join(dir, 'notes.txt'), 'pas une image')
    await new Promise((resolve) => setTimeout(resolve, 500))

    expect(added).toEqual([])
    rmSync(dir, { recursive: true, force: true })
  })

  it('ignore les images d’un dossier caché', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-watch-'))
    const hidden = join(dir, '.secret')
    const added: string[] = []
    mkdirSync(hidden)

    const watcher = watchLibrary(dir, {
      upsert: (path) => {
        added.push(path)
      },
      remove: () => {}
    })
    watchers.push(watcher)
    await watcher.ready

    writeFileSync(join(hidden, 'oeuvre.jpg'), 'contenu')
    await new Promise((resolve) => setTimeout(resolve, 800))

    expect(added).toEqual([])
    rmSync(dir, { recursive: true, force: true })
  })

  it('n’exécute pas la reprise d’un événement après la fermeture', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'galerie-watch-'))
    const file = join(dir, 'oeuvre.jpg')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    let calls = 0

    const watcher = watchLibrary(dir, {
      upsert: () => {
        calls += 1
        throw new Error('fichier verrouillé')
      },
      remove: () => {}
    })
    await watcher.ready

    writeFileSync(file, 'contenu')
    await vi.waitFor(() => expect(calls).toBe(1), { timeout: 4000 })
    await watcher.close()

    await new Promise((resolve) => setTimeout(resolve, 800))
    expect(calls).toBe(1)
    expect(warn).not.toHaveBeenCalled()
    rmSync(dir, { recursive: true, force: true })
  })
})
