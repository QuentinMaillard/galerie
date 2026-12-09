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

  it('bascule le panneau d’informations avec ⌘⇧E ou Ctrl+Maj+E', () => {
    expect(viewerIntent('e', false, { metaKey: true, shiftKey: true })).toBe('toggle-info')
    expect(viewerIntent('E', true, { metaKey: true, shiftKey: true })).toBe('toggle-info')
    expect(viewerIntent('e', false, { ctrlKey: true, shiftKey: true })).toBe('toggle-info')
  })

  it('n’ouvre pas le panneau sans la combinaison complète', () => {
    expect(viewerIntent('e', false)).toBeNull()
    expect(viewerIntent('i', false)).toBeNull()
    expect(viewerIntent('e', false, { metaKey: true })).toBeNull()
    expect(viewerIntent('e', false, { shiftKey: true })).toBeNull()
    expect(viewerIntent('e', false, { metaKey: true, shiftKey: true, altKey: true })).toBeNull()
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
