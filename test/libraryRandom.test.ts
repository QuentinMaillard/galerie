import { describe, it, expect } from 'vitest'
import type { ImageEntry } from '../src/shared/types'
import { drawRanks } from '../src/renderer/src/library/random'

function entry(id: string): ImageEntry {
  return {
    id,
    name: `${id}.jpg`,
    relativePath: `${id}.jpg`,
    width: 100,
    height: 100,
    thumbUrl: `thumb://${id}`,
    fullUrl: `image://${id}`,
    addedAt: 1
  }
}

describe('drawRanks', () => {
  it('attribue un rang unique à chaque œuvre', () => {
    const ranks = drawRanks([entry('a'), entry('b'), entry('c')])

    expect([...ranks.keys()].sort()).toEqual(['a', 'b', 'c'])
    expect([...ranks.values()].sort()).toEqual([0, 1, 2])
  })

  it('est déterministe avec un générateur injecté', () => {
    const values = [0, 0]
    let index = 0
    const random = () => values[index++]

    const ranks = drawRanks([entry('a'), entry('b'), entry('c')], random)

    expect(Object.fromEntries(ranks)).toEqual({ b: 0, c: 1, a: 2 })
  })

  it('ne modifie pas la liste reçue', () => {
    const images = [entry('a'), entry('b')]
    drawRanks(images)

    expect(images.map((image) => image.id)).toEqual(['a', 'b'])
  })

  it('renvoie une carte vide pour une collection vide', () => {
    expect(drawRanks([]).size).toBe(0)
  })
})
