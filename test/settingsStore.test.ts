import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsStore } from '../src/main/settingsStore'
import { DEFAULT_VAULT_SETTINGS } from '../src/shared/settings'

const VAULT = '/art/monet'

let dir: string
let file: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'galerie-reglages-'))
  file = join(dir, 'settings.json')
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('SettingsStore', () => {
  it('rend les défauts sans créer de fichier pour un coffre inconnu', () => {
    const store = new SettingsStore(file)

    expect(store.get(VAULT)).toEqual(DEFAULT_VAULT_SETTINGS)
    expect(existsSync(file)).toBe(false)
  })

  it('relit les réglages écrits au démarrage suivant', () => {
    new SettingsStore(file).set(VAULT, { slideshowSeconds: 10, imageWidth: 400 })

    const reloaded = new SettingsStore(file)

    expect(reloaded.get(VAULT)).toEqual({ slideshowSeconds: 10, imageWidth: 400 })
  })

  it('ne change que les champs du patch', () => {
    const store = new SettingsStore(file)
    store.set(VAULT, { imageWidth: 400 })

    store.set(VAULT, { slideshowSeconds: 20 })

    expect(store.get(VAULT)).toEqual({ slideshowSeconds: 20, imageWidth: 400 })
  })

  it('isole les réglages par coffre', () => {
    const store = new SettingsStore(file)
    store.set(VAULT, { imageWidth: 400 })
    store.set('/art/autre', { imageWidth: 220 })

    expect(store.get(VAULT)).toEqual({ ...DEFAULT_VAULT_SETTINGS, imageWidth: 400 })
    expect(store.get('/art/autre')).toEqual({ ...DEFAULT_VAULT_SETTINGS, imageWidth: 220 })
    expect(new SettingsStore(file).get(VAULT)).toEqual({
      ...DEFAULT_VAULT_SETTINGS,
      imageWidth: 400
    })
  })

  it('tolère un fichier corrompu sans échouer', () => {
    writeFileSync(file, '{ pas du json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const store = new SettingsStore(file)

    expect(store.get(VAULT)).toEqual(DEFAULT_VAULT_SETTINGS)
    expect(warn).toHaveBeenCalled()
  })

  it('ignore une entrée corrompue sans perdre les autres', () => {
    writeFileSync(
      file,
      JSON.stringify({
        vaults: {
          [VAULT]: { slideshowSeconds: 10, imageWidth: 400 },
          '/art/autre': 'pas un objet'
        }
      })
    )
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const store = new SettingsStore(file)

    expect(store.get(VAULT)).toEqual({ slideshowSeconds: 10, imageWidth: 400 })
    expect(store.get('/art/autre')).toEqual(DEFAULT_VAULT_SETTINGS)
  })

  it('ne modifie pas l’état en mémoire quand l’écriture échoue', () => {
    const blocker = join(dir, 'blocker')
    writeFileSync(blocker, 'pas un dossier')
    const store = new SettingsStore(join(blocker, 'settings.json'))

    expect(() => store.set(VAULT, { imageWidth: 400 })).toThrow()
    expect(store.get(VAULT)).toEqual(DEFAULT_VAULT_SETTINGS)
  })
})
