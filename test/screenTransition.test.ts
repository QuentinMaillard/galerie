import { afterEach, describe, expect, it, vi } from 'vitest'
import { DUR_UI_MS } from '../src/renderer/src/motion'
import { screen } from '../src/renderer/src/screenTransition'

const node = {} as Element

function styleAt(t: number, params?: Parameters<typeof screen>[1]): string {
  const config = screen(node, params)
  return config.css?.(t, 1 - t) ?? ''
}

describe('transition d’écran', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('dure le temps de l’interface', () => {
    expect(screen(node).duration).toBe(DUR_UI_MS)
    expect(screen(node, { duration: 0 }).duration).toBe(0)
  })

  it('part d’un léger retrait puis se pose', () => {
    expect(styleAt(0)).toContain('opacity:0')
    expect(styleAt(0)).toContain('translate3d(0, 6px, 0)')
    expect(styleAt(0)).toContain('scale(0.995)')
    expect(styleAt(1)).toContain('opacity:1')
    expect(styleAt(1)).toContain('translate3d(0, 0px, 0)')
    expect(styleAt(1)).toContain('scale(1)')
  })

  it('accepte la même grammaire sans déplacement', () => {
    expect(styleAt(0, { rise: 0, scale: 1 })).toContain('translate3d(0, 0px, 0)')
    expect(styleAt(0, { rise: 0, scale: 1 })).toContain('scale(1)')
  })

  it('s’annule quand le mouvement est réduit', () => {
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: true })
    })
    expect(screen(node).duration).toBe(0)
  })
})
