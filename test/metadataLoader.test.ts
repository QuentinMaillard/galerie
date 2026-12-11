import { describe, it, expect } from 'vitest'
import { loadCurrentMetadata } from '../src/renderer/src/viewer/metadataLoader'
import type { ImageMetadata } from '../src/shared/types'

const metadata: ImageMetadata = {
  title: 'La Tempête',
  artist: 'Anders Zorn',
  year: '1888',
  tags: [],
  favorite: false,
  comment: '',
  fields: { type: ['Peinture à l’huile'], mouvement: ['Romantisme'] }
}

function deferredRead() {
  let resolve!: (value: ImageMetadata) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<ImageMetadata>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { read: () => promise, resolve, reject }
}

describe('loadCurrentMetadata', () => {
  it('rend la lecture quand aucune navigation ne l’a périmée', async () => {
    const { read, resolve } = deferredRead()
    const pending = loadCurrentMetadata(read, 'a', () => false)

    resolve(metadata)
    await expect(pending).resolves.toBe(metadata)
  })

  it('jette une réponse arrivée après une navigation', async () => {
    const { read, resolve } = deferredRead()
    let stale = false
    const pending = loadCurrentMetadata(read, 'a', () => stale)

    stale = true
    resolve(metadata)
    await expect(pending).resolves.toBeNull()
  })

  it('ignore une erreur devenue périmée', async () => {
    const { read, reject } = deferredRead()
    let stale = false
    const pending = loadCurrentMetadata(read, 'a', () => stale)

    stale = true
    reject(new Error('exiftool a échoué'))
    await expect(pending).resolves.toBeNull()
  })

  it('propage une erreur encore d’actualité', async () => {
    const { read, reject } = deferredRead()
    const pending = loadCurrentMetadata(read, 'a', () => false)

    reject(new Error('exiftool a échoué'))
    await expect(pending).rejects.toThrow(/échoué/)
  })
})
