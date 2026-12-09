import { describe, it, expect, vi } from 'vitest'
import { setFavoriteFor } from '../src/main/favoriteRequest'

const knownId = 'a'.repeat(64)

function deps(overrides: Partial<Parameters<typeof setFavoriteFor>[2]> = {}) {
  return {
    isValidId: (id: string) => /^[0-9a-f]{64}$/.test(id),
    sourcePath: vi.fn((id: string) => (id === knownId ? '/tmp/oeuvre.jpg' : undefined)),
    write: vi.fn(async () => {}),
    ...overrides
  }
}

describe('setFavoriteFor', () => {
  it('refuse un identifiant invalide sans toucher au disque', async () => {
    const spies = deps()

    await expect(setFavoriteFor(42, true, spies)).rejects.toThrow(/invalide/)
    await expect(setFavoriteFor('pas-un-sha', true, spies)).rejects.toThrow(/invalide/)

    expect(spies.sourcePath).not.toHaveBeenCalled()
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse une image absente du registre', async () => {
    const spies = deps()

    await expect(setFavoriteFor('b'.repeat(64), true, spies)).rejects.toThrow(/inconnue/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('refuse une valeur qui n’est pas un booléen', async () => {
    const spies = deps()

    await expect(setFavoriteFor(knownId, 'oui', spies)).rejects.toThrow(/invalide/)
    expect(spies.write).not.toHaveBeenCalled()
  })

  it('écrit le fichier résolu et rend l’identifiant validé', async () => {
    const spies = deps()

    await expect(setFavoriteFor(knownId, true, spies)).resolves.toEqual({
      id: knownId,
      source: '/tmp/oeuvre.jpg',
      favorite: true
    })
    expect(spies.write).toHaveBeenCalledWith('/tmp/oeuvre.jpg', true)
  })

  it('propage l’échec d’écriture', async () => {
    const failure = new Error('exiftool a échoué')
    const spies = deps({ write: vi.fn(async () => Promise.reject(failure)) })

    await expect(setFavoriteFor(knownId, false, spies)).rejects.toBe(failure)
  })
})
