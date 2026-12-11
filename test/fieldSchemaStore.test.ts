import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FieldSchemaStore, fieldSchemaFile } from '../src/main/fieldSchemaStore'
import { defaultFieldSchema, normalizeFieldSchema } from '../src/shared/fields'

let vault: string

beforeEach(() => {
  vault = mkdtempSync(join(tmpdir(), 'galerie-champs-'))
})

afterEach(() => {
  rmSync(vault, { recursive: true, force: true })
  vi.restoreAllMocks()
})

function writeSchema(content: string): void {
  mkdirSync(join(vault, '.galerie'), { recursive: true })
  writeFileSync(fieldSchemaFile(vault), content)
}

describe('FieldSchemaStore', () => {
  it('crée le schéma à la première ouverture d’un coffre', () => {
    const store = new FieldSchemaStore()

    const schema = store.get(vault)

    expect(schema).toEqual(defaultFieldSchema())
    const file = fieldSchemaFile(vault)
    expect(file.startsWith(join(vault, '.galerie'))).toBe(true)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(defaultFieldSchema())
  })

  it('relit un schéma existant sans le réécrire', () => {
    const stored = normalizeFieldSchema({
      custom: [{ slug: 'lieu', label: 'Lieu', kind: 'text' }],
      firstOpenDone: true
    })
    writeSchema(JSON.stringify(stored))

    const schema = new FieldSchemaStore().get(vault)

    expect(schema.custom.map((field) => field.slug)).toContain('lieu')
    expect(schema.firstOpenDone).toBe(true)
  })

  it('cache le schéma par coffre et l’oublie sur demande', () => {
    const store = new FieldSchemaStore()
    store.get(vault)
    writeSchema(JSON.stringify({ refusedTags: ['Type/Huile'] }))

    expect(store.get(vault).refusedTags).toEqual([])

    store.forget(vault)

    expect(store.get(vault).refusedTags).toEqual(['Type/Huile'])
  })

  it('persiste un schéma modifié et normalise sa forme', () => {
    const store = new FieldSchemaStore()
    const schema = store.get(vault)
    const withField = {
      ...schema,
      custom: [...schema.custom, { slug: 'lieu', label: 'Lieu', kind: 'text', order: 9, hidden: true }],
      firstOpenDone: true
    }

    store.set(vault, withField)

    const reloaded = new FieldSchemaStore().get(vault)
    expect(reloaded.custom.at(-1)).toMatchObject({ slug: 'lieu', order: 4, hidden: true })
    expect(reloaded.firstOpenDone).toBe(true)
  })

  it('ne réécrit pas un fichier corrompu', () => {
    writeSchema('{ pas du json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const schema = new FieldSchemaStore().get(vault)

    expect(schema).toEqual(defaultFieldSchema())
    expect(readFileSync(fieldSchemaFile(vault), 'utf8')).toBe('{ pas du json')
    expect(warn).toHaveBeenCalled()
  })

  it('crée le dossier caché au premier accès', () => {
    expect(existsSync(fieldSchemaFile(vault))).toBe(false)
    new FieldSchemaStore().get(vault)
    expect(existsSync(fieldSchemaFile(vault))).toBe(true)
  })
})
