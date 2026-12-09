import { describe, expect, it } from 'vitest'
import { resolveCurrentIndex } from '../src/renderer/src/viewer/currentIndex'

describe('resolveCurrentIndex', () => {
  it('suit l’œuvre quand sa place change dans la série', () => {
    expect(resolveCurrentIndex(['c', 'a', 'b'], 'c', 2)).toEqual({
      index: 0,
      id: 'c'
    })
  })

  it('ramène l’index dans les bornes quand l’œuvre a disparu', () => {
    expect(resolveCurrentIndex(['a', 'b'], 'c', 2)).toEqual({ index: 1, id: 'b' })
    expect(resolveCurrentIndex(['a', 'b'], 'c', 0)).toEqual({ index: 0, id: 'a' })
  })

  it('ne fait rien sans œuvre courante ni série', () => {
    expect(resolveCurrentIndex([], 'a', 0)).toBeNull()
    expect(resolveCurrentIndex(['a'], undefined, 0)).toBeNull()
  })
})
