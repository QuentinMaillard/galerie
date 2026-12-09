import { describe, it, expect } from 'vitest'
import { viewerIntent } from '../src/renderer/src/viewer/shortcuts'

describe('viewerIntent', () => {
  it('ferme le panneau d’abord quand il est ouvert', () => {
    expect(viewerIntent('Escape', true)).toBe('close-panel')
  })

  it('quitte la visionneuse quand le panneau est fermé', () => {
    expect(viewerIntent('Escape', false)).toBe('close')
  })

  it('parcourt la série avec les flèches', () => {
    expect(viewerIntent('ArrowLeft', false)).toBe('previous')
    expect(viewerIntent('ArrowRight', false)).toBe('next')
  })

  it('ouvre le panneau d’informations avec I', () => {
    expect(viewerIntent('i', false)).toBe('toggle-info')
    expect(viewerIntent('I', true)).toBe('toggle-info')
  })

  it('bascule le favori avec F', () => {
    expect(viewerIntent('f', false)).toBe('toggle-favorite')
    expect(viewerIntent('F', true)).toBe('toggle-favorite')
  })

  it('réserve Espace au diaporama', () => {
    expect(viewerIntent(' ', false)).toBe('toggle-slideshow')
    expect(viewerIntent('Spacebar', false)).toBe('toggle-slideshow')
  })

  it('ignore les autres touches', () => {
    expect(viewerIntent('ArrowUp', false)).toBeNull()
    expect(viewerIntent('Enter', false)).toBeNull()
  })
})
