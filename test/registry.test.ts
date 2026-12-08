import { describe, it, expect, beforeEach } from 'vitest'
import { getSourcePath, isValidImageId, setRegistry } from '../src/main/registry'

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

describe('isValidImageId', () => {
  it('accepte un sha256 hexadécimal', () => {
    expect(isValidImageId('a'.repeat(64))).toBe(true)
    expect(isValidImageId('0123456789abcdef'.repeat(4))).toBe(true)
  })

  it('refuse tout ce qui n’est pas exactement 64 caractères hexadécimaux minuscules', () => {
    expect(isValidImageId('a'.repeat(63))).toBe(false)
    expect(isValidImageId('a'.repeat(65))).toBe(false)
    expect(isValidImageId('A'.repeat(64))).toBe(false)
    expect(isValidImageId(`${'a'.repeat(63)}g`)).toBe(false)
    expect(isValidImageId('../'.repeat(22))).toBe(false)
    expect(isValidImageId('')).toBe(false)
  })
})
