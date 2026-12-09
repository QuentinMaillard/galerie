import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRemovalGrace } from '../src/main/removalGrace'

afterEach(() => {
  vi.useRealTimers()
})

describe('createRemovalGrace', () => {
  it('ne supprime qu’après le délai de grâce', () => {
    vi.useFakeTimers()
    const remove = vi.fn()
    const grace = createRemovalGrace(2000)

    grace.schedule('/a.jpg', remove)
    expect(remove).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1999)
    expect(remove).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(remove).toHaveBeenCalledOnce()
  })

  it('annule une suppression quand le fichier réapparaît', () => {
    vi.useFakeTimers()
    const remove = vi.fn()
    const grace = createRemovalGrace(2000)

    grace.schedule('/a.jpg', remove)
    grace.cancel('/a.jpg')
    vi.advanceTimersByTime(2000)

    expect(remove).not.toHaveBeenCalled()
  })

  it('ne garde qu’un seul délai par chemin et oublie tout à la fermeture', () => {
    vi.useFakeTimers()
    const remove = vi.fn()
    const grace = createRemovalGrace(2000)

    grace.schedule('/a.jpg', remove)
    grace.schedule('/a.jpg', remove)
    grace.schedule('/b.jpg', remove)
    grace.clear()
    vi.advanceTimersByTime(2000)

    expect(remove).not.toHaveBeenCalled()
  })
})
