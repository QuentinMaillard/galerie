import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readJsonFile, writeJsonAtomic } from '../src/main/jsonFile'

let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'galerie-jsonfile-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('readJsonFile', () => {
  it('signale un fichier absent sans erreur', () => {
    expect(readJsonFile(join(dir, 'absent.json'), () => null)).toEqual({ status: 'missing' })
  })

  it('rend la valeur validée', () => {
    const file = join(dir, 'ok.json')
    writeFileSync(file, JSON.stringify({ name: 'art' }))

    const result = readJsonFile(file, (value) =>
      typeof value === 'object' && value !== null && 'name' in value ? (value as { name: string }) : null
    )

    expect(result).toEqual({ status: 'ok', value: { name: 'art' } })
  })

  it('distingue un JSON mal formé d’un rejet du validateur', () => {
    const file = join(dir, 'bad.json')
    writeFileSync(file, '{ pas du json')

    const malformed = readJsonFile(file, () => null)
    expect(malformed.status).toBe('invalid')
    expect(malformed.status === 'invalid' && malformed.error).toBeInstanceOf(Error)

    writeFileSync(file, '42')
    expect(readJsonFile(file, () => null)).toEqual({ status: 'invalid' })
  })

  it('traite une exception du validateur comme invalide', () => {
    const file = join(dir, 'throw.json')
    writeFileSync(file, '{}')

    const result = readJsonFile(file, () => {
      throw new Error('validation')
    })

    expect(result.status).toBe('invalid')
    expect(result.status === 'invalid' && result.error).toBeInstanceOf(Error)
  })

  it('signale un fichier illisible', () => {
    const result = readJsonFile(dir, () => null)

    expect(result.status).toBe('unreadable')
  })
})

describe('writeJsonAtomic', () => {
  it('crée les dossiers, écrit le JSON et ne laisse pas de temporaire', () => {
    const file = join(dir, 'nested', 'data.json')

    writeJsonAtomic(file, { name: 'art' })

    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ name: 'art' })
    expect(existsSync(`${file}.tmp`)).toBe(false)
  })

  it('remplace un fichier existant', () => {
    const file = join(dir, 'data.json')
    writeFileSync(file, JSON.stringify({ old: true }))

    writeJsonAtomic(file, { name: 'art' })

    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ name: 'art' })
  })
})
