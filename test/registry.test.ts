import { describe, it, expect, beforeEach } from 'vitest'
import { getSourcePath, setRegistry } from '../src/main/registry'

describe('registry', () => {
  beforeEach(() => setRegistry([]))

  it('résout un identifiant vers le fichier source', () => {
    setRegistry([
      { id: 'a', path: '/art/a.jpg' },
      { id: 'b', path: '/art/b.png' }
    ])
    expect(getSourcePath('a')).toBe('/art/a.jpg')
    expect(getSourcePath('b')).toBe('/art/b.png')
    expect(getSourcePath('inconnu')).toBeUndefined()
  })

  it('remplace entièrement le registre à chaque scan', () => {
    setRegistry([{ id: 'a', path: '/art/a.jpg' }])
    setRegistry([{ id: 'b', path: '/art/b.jpg' }])
    expect(getSourcePath('a')).toBeUndefined()
    expect(getSourcePath('b')).toBe('/art/b.jpg')
  })
})
