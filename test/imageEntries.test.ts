import { describe, expect, it } from 'vitest'
import { keepKnownDimensions } from '../src/renderer/src/library/imageEntries'
import type { ImageEntry } from '../src/shared/types'

const existing: ImageEntry = {
  id: 'a',
  name: 'a.jpg',
  relativePath: 'a.jpg',
  width: 1200,
  height: 800,
  thumbUrl: 'thumb://a',
  fullUrl: 'image://a',
  addedAt: 1
}

describe('keepKnownDimensions', () => {
  it('garde le ratio connu quand la nouvelle lecture échoue', () => {
    const next = { ...existing, width: 0, height: 0 }
    expect(keepKnownDimensions(next, existing)).toEqual(existing)
  })

  it('accepte une lecture complète', () => {
    const next = { ...existing, width: 640, height: 480 }
    expect(keepKnownDimensions(next, existing)).toEqual(next)
  })

  it('ne complète pas une dimension encore inconnue', () => {
    const next = { ...existing, width: 0, height: 0 }
    expect(keepKnownDimensions(next, undefined)).toEqual(next)
  })
})
