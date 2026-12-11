import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { exiftool } from 'exiftool-vendored'
import type { WriteTags } from 'exiftool-vendored'
import { readImageMetadata, closeMetadataReader } from '../src/main/metadata'
import { defaultFieldSchema } from '../src/shared/fields'
import { scanImages } from '../src/main/scanner'
import { LibraryIndex } from '../src/main/libraryIndex'

// Ces tests touchent exiftool pour de vrai, mais uniquement dans un dossier
// temporaire : la collection `oeuvres/` n'est jamais modifiée.
let root: string
let annotated: string
let png: string
let plain: string
let broken: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'galerie-metadata-'))
  annotated = join(root, 'annotee.jpg')
  png = join(root, 'annotee.png')
  plain = join(root, 'vierge.jpg')
  broken = join(root, 'cassee.jpg')

  const image = await sharp({
    create: { width: 32, height: 24, channels: 3, background: '#cccccc' }
  })
    .jpeg()
    .toBuffer()
  const pngImage = await sharp(image).png().toBuffer()
  await writeFile(annotated, image)
  await writeFile(png, pngImage)
  await writeFile(plain, image)
  await writeFile(broken, 'pas une image')

  // Les préfixes de groupe sont acceptés à l'exécution mais absents du type
  // `WriteTags` : le test vérifie justement ce chemin d'écriture.
  const tags = {
    'XMP-dc:Title': 'La Tempête',
    'XMP-dc:Creator': 'Anders Zorn',
    'XMP-dc:Type': ['Peinture à l’huile', 'Gravure'],
    'XMP-iptcCore:IntellectualGenre': 'Portrait; Baroque',
    'XMP-dc:Date': '1888',
    'XMP-dc:Subject': ['mer', 'nuit', 'Mouvement/Portrait', 'inconnu/x'],
    'IPTC:Keywords': ['mer', 'orage', 'Type/Gravure', 'Collection/La mer'],
    Marked: true
  } as unknown as WriteTags

  for (const file of [annotated, png]) {
    await exiftool.write(file, tags, ['-overwrite_original'])
  }
})

afterAll(async () => {
  await closeMetadataReader()
  await rm(root, { recursive: true, force: true })
})

describe('readImageMetadata', () => {
  it('relit les champs écrits, favori compris, avec les doublons de tags fusionnés', async () => {
    await expect(readImageMetadata(annotated, defaultFieldSchema())).resolves.toEqual({
      title: 'La Tempête',
      artist: 'Anders Zorn',
      year: '1888',
      tags: ['mer', 'nuit', 'inconnu/x', 'orage'],
      favorite: true,
      comment: '',
      fields: {
        mouvement: ['Portrait'],
        type: ['Gravure'],
        collection: ['La mer']
      }
    })
  })

  it('lit aussi les métadonnées d’un PNG', async () => {
    const metadata = await readImageMetadata(png, defaultFieldSchema())
    expect(metadata.title).toBe('La Tempête')
    expect(metadata.tags).toEqual(['mer', 'nuit', 'inconnu/x', 'orage'])
    expect(metadata.favorite).toBe(true)
  })
})

describe('scanImages', () => {
  it('liste les fichiers sans lire les métadonnées et tolère une image illisible', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      const entries = await scanImages(root)
      const byName = new Map(entries.map((entry) => [entry.name, entry]))

      expect(entries).toHaveLength(4)

      const found = byName.get('annotee')
      expect(found).toBeDefined()
      expect(found).not.toHaveProperty('metadata')
      expect(found?.addedAt).toBeGreaterThan(0)
      expect(found?.thumbUrl).toBe(`thumb://${found?.id}`)
      expect(found?.fullUrl).toBe(`image://${found?.id}`)

      // Un fichier qui n'est pas une image reste listé, sans dimensions, et
      // ne fait pas échouer le scan.
      const brokenEntry = byName.get('cassee')
      expect(brokenEntry?.width).toBe(0)
      expect(brokenEntry?.height).toBe(0)
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })

  it('ignore le dossier caché du schéma, même avec un nom d’image dedans', async () => {
    const collection = await mkdtemp(join(tmpdir(), 'galerie-schema-'))
    try {
      await mkdir(join(collection, '.galerie'), { recursive: true })
      await writeFile(join(collection, '.galerie', 'dedans.jpg'), 'pas une image')
      await writeFile(join(collection, '.galerie', 'fields.json'), '{}')

      const entries = await scanImages(collection)

      expect(entries).toEqual([])
    } finally {
      await rm(collection, { recursive: true, force: true })
    }
  })

  it('utilise les dimensions en cache sans décoder le fichier', async () => {
    const collection = await mkdtemp(join(tmpdir(), 'galerie-dimensions-'))
    try {
      await writeFile(join(collection, 'illisible.jpg'), 'pas une image')
      const cachedDimensions = vi.fn(() => ({ width: 42, height: 24 }))

      const entries = await scanImages(collection, cachedDimensions)

      expect(entries).toHaveLength(1)
      expect(entries[0]).toMatchObject({ width: 42, height: 24 })
      expect(cachedDimensions).toHaveBeenCalledOnce()
    } finally {
      await rm(collection, { recursive: true, force: true })
    }
  })

  it('conserve la date de première détection après un déplacement entre sous-dossiers', async () => {
    const collection = await mkdtemp(join(tmpdir(), 'galerie-move-'))
    try {
      await mkdir(join(collection, 'salle'))
      await mkdir(join(collection, 'reserve'))
      const source = join(collection, 'salle', 'oeuvre.jpg')
      const image = await sharp({
        create: { width: 16, height: 16, channels: 3, background: '#888888' }
      })
        .jpeg()
        .toBuffer()
      await writeFile(source, image)

      const index = new LibraryIndex(join(collection, 'index.json'))
      const first = index.reconcile(collection, await scanImages(collection))
      const addedAt = first.get(source)
      expect(addedAt).toBeGreaterThan(0)

      const target = join(collection, 'reserve', 'oeuvre.jpg')
      await rename(source, target)

      const entries = await scanImages(collection)
      const moved = index.reconcile(collection, entries)

      expect(entries).toHaveLength(1)
      expect(moved.get(target)).toBe(addedAt)
    } finally {
      await rm(collection, { recursive: true, force: true })
    }
  })
})
