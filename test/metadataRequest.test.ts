import { describe, it, expect, vi } from 'vitest'
import { readMetadataFor } from '../src/main/metadataRequest'
import type { ImageMetadata } from '../src/shared/types'

const knownId = 'a'.repeat(64)
const metadata: ImageMetadata = {
  title: 'La Tempête',
  artist: 'Anders Zorn',
  genre: 'Portrait',
  tags: ['mer'],
  favorite: false
}

function deps(overrides: Partial<Parameters<typeof readMetadataFor>[1]> = {}) {
  return {
    isValidId: (id: unknown) => typeof id === 'string' && /^[0-9a-f]{64}$/.test(id),
    sourcePath: vi.fn((id: string) => (id === knownId ? '/tmp/oeuvre.jpg' : undefined)),
    read: vi.fn(async () => metadata),
    ...overrides
  }
}

describe('readMetadataFor', () => {
  it('refuse un identifiant non textuel ou mal formé sans toucher au disque', async () => {
    const spies = deps()

    await expect(readMetadataFor(42, spies)).rejects.toThrow(/invalide/)
    await expect(readMetadataFor('pas-un-sha', spies)).rejects.toThrow(/invalide/)

    expect(spies.sourcePath).not.toHaveBeenCalled()
    expect(spies.read).not.toHaveBeenCalled()
  })

  it('refuse une image absente du registre', async () => {
    const spies = deps()

    await expect(readMetadataFor('b'.repeat(64), spies)).rejects.toThrow(/inconnue/)
    expect(spies.read).not.toHaveBeenCalled()
  })

  it('lit le fichier résolu pour un identifiant connu', async () => {
    const spies = deps()

    await expect(readMetadataFor(knownId, spies)).resolves.toBe(metadata)
    expect(spies.read).toHaveBeenCalledWith('/tmp/oeuvre.jpg')
  })

  it('propage l’erreur de lecture', async () => {
    const failure = new Error('exiftool a échoué')
    const spies = deps({ read: vi.fn(async () => Promise.reject(failure)) })

    await expect(readMetadataFor(knownId, spies)).rejects.toBe(failure)
  })
})
