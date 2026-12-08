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
  writeFavorite
} from '../src/main/metadata'

// Écritures réelles, mais sur une copie temporaire : `oeuvres/` n'est jamais
// touché.
let root: string
let favori: string
let etiquete: string
let webp: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'galerie-favori-'))
  favori = join(root, 'favori.jpg')
  etiquete = join(root, 'etiquete.jpg')
  webp = join(root, 'favori.webp')

  const image = await sharp({
    create: { width: 32, height: 24, channels: 3, background: '#cccccc' }
  })
    .jpeg()
    .toBuffer()
  await writeFile(favori, image)
  await writeFile(etiquete, image)
  await writeFile(webp, await sharp(image).webp().toBuffer())

  const tags = {
    'XMP-dc:Title': 'La Tempête',
    'XMP-xmp:Label': 'rouge'
  } as unknown as WriteTags
  await exiftool.write(etiquete, tags, ['-overwrite_original'])
})

afterAll(async () => {
  await closeMetadataReader()
  await rm(root, { recursive: true, force: true })
})

describe('writeFavorite', () => {
  it('pose et retire le favori sans laisser de sauvegarde et sans déplacer la date du fichier', async () => {
    const before = await stat(favori)
    await writeFavorite(favori, true)
    await expect(readImageMetadata(favori)).resolves.toMatchObject({
      favorite: true
    })

    await writeFavorite(favori, false)
    await expect(readImageMetadata(favori)).resolves.toMatchObject({
      favorite: false
    })

    expect(await readdir(root)).not.toContain('favori.jpg_original')
    // `-P` préserve mtime à la seconde près (précision d'exiftool) : la
    // miniature n'est pas régénérée à chaque bascule.
    expect((await stat(favori)).mtimeMs).toBe(Math.floor(before.mtimeMs / 1000) * 1000)
  })

  it('écrit le favori dans un WebP', async () => {
    await writeFavorite(webp, true)
    await expect(readImageMetadata(webp)).resolves.toMatchObject({ favorite: true })

    await writeFavorite(webp, false)
    await expect(readImageMetadata(webp)).resolves.toMatchObject({ favorite: false })

    expect(await readdir(root)).not.toContain('favori.webp_original')
  })

  it('écrit Marked sans toucher à une étiquette couleur existante', async () => {
    await writeFavorite(etiquete, true)
    const metadata = await readImageMetadata(etiquete)
    const raw = await exiftool.read(etiquete, { groupNames: true, readArgs: [] })

    expect(metadata.favorite).toBe(true)
    expect(metadata.title).toBe('La Tempête')
    expect(raw['XMP:Label']).toBe('rouge')
    expect(raw['XMP:Marked']).toBe(true)

    await writeFavorite(etiquete, false)
    const after = await exiftool.read(etiquete, { groupNames: true, readArgs: [] })

    expect(after['XMP:Label']).toBe('rouge')
    expect(after['XMP:Marked']).toBeUndefined()
    expect(await readdir(root)).not.toContain('etiquete.jpg_original')
  })
})
