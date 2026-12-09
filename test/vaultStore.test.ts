import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VaultStore } from '../src/main/vaultStore'

let dir: string
let file: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'galerie-coffres-'))
  file = join(dir, 'vaults.json')
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('VaultStore', () => {
  it('ajoute un dossier comme coffre et le retient comme dernier ouvert', () => {
    const store = new VaultStore(file)

    expect(store.add('/art/impressionnisme', 'Impressionnisme', 100)).toEqual({
      path: '/art/impressionnisme',
      name: 'Impressionnisme'
    })
    expect(store.list()).toEqual([
      { path: '/art/impressionnisme', name: 'Impressionnisme' }
    ])
    expect(store.lastOpenedPath()).toBe('/art/impressionnisme')
  })

  it('retombe sur le nom du dossier quand l’étiquette est vide', () => {
    const store = new VaultStore(file)

    expect(store.add('/art/monet', '   ', 100).name).toBe('monet')
  })

  it('n’ajoute pas deux fois le même dossier et garde son étiquette', () => {
    const store = new VaultStore(file)
    store.add('/art/monet', 'Monet', 100)

    const again = store.add('/art/monet', 'Autre nom', 200)

    expect(again.name).toBe('Monet')
    expect(store.list()).toHaveLength(1)
    expect(store.lastOpenedPath()).toBe('/art/monet')
  })

  it('trie les coffres par dernière ouverture', () => {
    const store = new VaultStore(file)
    store.add('/art/a', 'A', 100)
    store.add('/art/b', 'B', 200)
    store.touch('/art/a', 300)

    expect(store.list().map((vault) => vault.name)).toEqual(['A', 'B'])
  })

  it('renomme l’étiquette sans changer le dossier', () => {
    const store = new VaultStore(file)
    store.add('/art/monet', 'Monet', 100)

    expect(store.rename('/art/monet', 'Nymphéas')).toEqual({
      path: '/art/monet',
      name: 'Nymphéas'
    })
    expect(store.get('/art/monet')?.name).toBe('Nymphéas')
  })

  it('retombe sur le nom du dossier quand le renommage est vide', () => {
    const store = new VaultStore(file)
    store.add('/art/monet', 'Monet', 100)

    expect(store.rename('/art/monet', ' ')).toEqual({
      path: '/art/monet',
      name: 'monet'
    })
  })

  it('ignore le renommage d’un coffre inconnu', () => {
    const store = new VaultStore(file)

    expect(store.rename('/art/inconnu', 'X')).toBeNull()
  })

  it('oublie un coffre retiré et son dernier ouvert', () => {
    const store = new VaultStore(file)
    store.add('/art/monet', 'Monet', 100)

    store.remove('/art/monet')

    expect(store.list()).toEqual([])
    expect(store.lastOpenedPath()).toBeNull()
  })

  it('relit la liste au démarrage suivant', () => {
    new VaultStore(file).add('/art/monet', 'Monet', 100)

    const reloaded = new VaultStore(file)

    expect(reloaded.list()).toEqual([{ path: '/art/monet', name: 'Monet' }])
    expect(reloaded.lastOpenedPath()).toBe('/art/monet')
  })

  it('tolère une liste corrompue sans échouer', () => {
    writeFileSync(file, '{ pas du json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const store = new VaultStore(file)

    expect(store.list()).toEqual([])
    expect(store.lastOpenedPath()).toBeNull()
    expect(warn).toHaveBeenCalled()
  })

  it('écarte un dernier ouvert qui ne figure pas dans la liste', () => {
    writeFileSync(
      file,
      JSON.stringify({
        vaults: [{ path: '/art/monet', name: 'Monet', lastOpenedAt: 100 }],
        lastOpenedPath: '/art/absent'
      })
    )

    expect(new VaultStore(file).lastOpenedPath()).toBeNull()
  })

  it('déduplique un chemin présent deux fois', () => {
    writeFileSync(
      file,
      JSON.stringify({
        vaults: [
          { path: '/art/monet', name: 'Monet', lastOpenedAt: 100 },
          { path: '/art/monet', name: 'Doublon', lastOpenedAt: 200 }
        ],
        lastOpenedPath: '/art/monet'
      })
    )

    expect(new VaultStore(file).list()).toEqual([
      { path: '/art/monet', name: 'Monet' }
    ])
  })

  it('ne modifie pas la liste en mémoire quand l’écriture échoue', () => {
    const blocker = join(dir, 'blocker')
    writeFileSync(blocker, 'pas un dossier')
    const store = new VaultStore(join(blocker, 'vaults.json'))

    expect(() => store.add('/art/monet', 'Monet', 100)).toThrow()
    expect(store.list()).toEqual([])
    expect(store.lastOpenedPath()).toBeNull()
  })
})