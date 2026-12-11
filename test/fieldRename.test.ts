import { describe, expect, it, vi } from 'vitest'
import { migrateFieldValues } from '../src/main/fieldRename'
import type { ImageMetadata, MetadataChanges } from '../src/shared/types'
import { defaultFieldSchema } from '../src/shared/fields'

const fromSchema = defaultFieldSchema()

function intermediate() {
  const schema = defaultFieldSchema()
  schema.custom = [
    ...schema.custom,
    { slug: 'techniques', label: 'Techniques', kind: 'text', order: 4, hidden: false }
  ]
  return schema
}

function metadata(fields: Record<string, string[]> = {}): ImageMetadata {
  return {
    title: '',
    artist: '',
    year: '',
    favorite: false,
    comment: '',
    tags: [],
    fields
  }
}

describe('migrateFieldValues', () => {
  it('recopie les valeurs du préfixe et laisse les fichiers vides intacts', async () => {
    const state = new Map<string, ImageMetadata>([
      ['/art/a.jpg', metadata({ type: ['Huile'] })],
      ['/art/b.jpg', metadata()]
    ])
    const read = vi.fn(async (file: string) => state.get(file) ?? metadata())
    const write = vi.fn(
      async (file: string, changes: MetadataChanges, _schema: unknown) => {
        const current = state.get(file) ?? metadata()
        const next = { ...current, fields: { ...current.fields, ...changes.fields } }
        state.set(file, next)
        return next
      }
    )

    const migrated = await migrateFieldValues({
      files: ['/art/a.jpg', '/art/b.jpg'],
      fromSchema,
      writeSchema: intermediate(),
      fromSlug: 'type',
      toSlug: 'techniques',
      read,
      write
    })

    expect(migrated).toBe(1)
    expect(write).toHaveBeenCalledTimes(1)
    expect(write).toHaveBeenCalledWith(
      '/art/a.jpg',
      { fields: { techniques: ['Huile'], type: [] } },
      expect.objectContaining({ version: 1 })
    )
    expect(state.get('/art/a.jpg')?.fields.techniques).toEqual(['Huile'])
    expect(state.get('/art/a.jpg')?.fields.type).toEqual([])
  })

  it('est idempotent : une seconde passe ne réécrit rien', async () => {
    const state = new Map<string, ImageMetadata>([
      ['/art/a.jpg', metadata({ type: ['Huile'] })]
    ])
    const read = vi.fn(async (file: string) => state.get(file) ?? metadata())
    const write = vi.fn(async (file: string, changes: MetadataChanges) => {
      const current = state.get(file) ?? metadata()
      const next = { ...current, fields: { ...current.fields, ...changes.fields } }
      state.set(file, next)
      return next
    })
    const deps = {
      files: ['/art/a.jpg'],
      fromSchema,
      writeSchema: intermediate(),
      fromSlug: 'type',
      toSlug: 'techniques',
      read,
      write
    }

    await migrateFieldValues(deps)
    await migrateFieldValues(deps)

    expect(write).toHaveBeenCalledTimes(1)
  })
})
