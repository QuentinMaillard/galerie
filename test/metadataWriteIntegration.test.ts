import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { exiftool } from 'exiftool-vendored'
import type { WriteTags } from 'exiftool-vendored'
import {
  closeMetadataReader,
  readImageMetadata,
  writeMetadata
} from '../src/main/metadata'

// Écritures réelles sur une copie temporaire : `oeuvres/` n'est jamais touché.
let root: string
let file: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'galerie-edition-'))
  file = join(root, 'oeuvre.jpg')

  const image = await sharp({
    create: { width: 32, height: 24, channels: 3, background: '#cccccc' }
  })
    .jpeg()
    .toBuffer()
  await writeFile(file, image)

  const tags = {
    'XMP-dc:Title': 'Ancien titre',
    'XMP-dc:Creator': 'Ancien artiste',
    'XMP-dc:Subject': ['ancien'],
    'IPTC:Keywords': ['ancien'],
    'XMP-xmp:Label': 'rouge'
  } as unknown as WriteTags
  await exiftool.write(file, tags, ['-overwrite_original'])
})

afterAll(async () => {
  await closeMetadataReader()
  await rm(root, { recursive: true, force: true })
})

describe('writeMetadata', () => {
  it('écrit titre, artiste, types, mouvements, année et tags sans toucher à l’étiquette couleur', async () => {
    const before = await stat(file)

    await writeMetadata(file, {
      title: 'La Tempête',
      artist: 'Anders Zorn',
      collection: 'Collection test',
      types: ['Peinture à l’huile', 'Gravure', 'peinture à l’huile'],
      movements: ['Romantisme', 'Japonisme'],
      year: '1888',
      tags: ['Mer', 'nuit', 'mer']
    })

    await expect(readImageMetadata(file)).resolves.toMatchObject({
      title: 'La Tempête',
      artist: 'Anders Zorn',
      collection: 'Collection test',
      types: ['Peinture à l’huile', 'Gravure'],
      movements: ['Romantisme', 'Japonisme'],
      year: '1888',
      tags: ['Mer', 'nuit']
    })

    const raw = (await exiftool.read(file, {
      groupNames: true,
      readArgs: []
    })) as Record<string, unknown>
    expect(raw['XMP:Label']).toBe('rouge')

    const after = await stat(file)
    expect(Math.floor(after.mtimeMs / 1000)).toBe(Math.floor(before.mtimeMs / 1000))
    expect(await readdir(root)).not.toContain('oeuvre.jpg_original')
  })

  it('écrit puis efface le commentaire dans la description XMP', async () => {
    await writeMetadata(file, { comment: 'Vue à Orsay, plus grande que prévu' })

    await expect(readImageMetadata(file)).resolves.toMatchObject({
      comment: 'Vue à Orsay, plus grande que prévu'
    })

    await writeMetadata(file, { comment: '' })

    await expect(readImageMetadata(file)).resolves.toMatchObject({ comment: '' })
    const raw = (await exiftool.read(file, {
      groupNames: true,
      readArgs: []
    })) as Record<string, unknown>
    expect(raw['XMP:Description']).toBeUndefined()
  })

  it('vide un champ sans perdre les autres', async () => {
    await writeMetadata(file, { title: '', types: [], movements: [], year: '', tags: [] })

    const metadata = await readImageMetadata(file)
    expect(metadata.title).toBe('')
    expect(metadata.tags).toEqual([])
    expect(metadata.types).toEqual([])
    expect(metadata.movements).toEqual([])
    expect(metadata.year).toBe('')
    expect(metadata.artist).toBe('Anders Zorn')
  })
})
