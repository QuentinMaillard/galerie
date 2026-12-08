import { describe, it, expect } from 'vitest'
import { actionForKey } from '../src/renderer/src/viewer/shortcuts'

describe('actionForKey', () => {
  it('ferme sur Échap', () => {
    expect(actionForKey('Escape')).toBe('close')
  })

  it('parcourt la série avec les flèches', () => {
    expect(actionForKey('ArrowLeft')).toBe('previous')
    expect(actionForKey('ArrowRight')).toBe('next')
  })

  it('ignore les autres touches', () => {
    expect(actionForKey('ArrowUp')).toBeNull()
    expect(actionForKey('i')).toBeNull()
    expect(actionForKey(' ')).toBeNull()
  })
})
