import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  closeMetadataReader,
  readImageMetadata,
  writeMetadata
} from '../src/main/metadata'
import { backfillFilenameMetadata } from '../src/main/filenameBackfill'

let root: string
let complete: string
let partial: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'galerie-nom-fichier-'))
  complete = join(root, 'Claude_Monet_Impression-Sunrise_1872.jpg')
  partial = join(root, 'Derek_Fordjour_Half-Mast.jpg')

  const image = await sharp({
    create: { width: 32, height: 24, channels: 3, background: '#cccccc' }
  })
    .jpeg()
    .toBuffer()
  await writeFile(complete, image)
  await writeFile(partial, image)
})

afterAll(async () => {
  await closeMetadataReader()
  await rm(root, { recursive: true, force: true })
})

describe('backfillFilenameMetadata', () => {
  it('écrit artiste, titre et année dans un fichier vierge', async () => {
    const before = await readImageMetadata(complete)

    const updated = await backfillFilenameMetadata(complete, before, writeMetadata)
    expect(updated).toMatchObject({
      artist: 'Claude Monet',
      title: 'Impression Sunrise',
      year: '1872'
    })

    await expect(readImageMetadata(complete)).resolves.toMatchObject({
      artist: 'Claude Monet',
      title: 'Impression Sunrise',
      year: '1872'
    })
    expect(await readdir(root)).not.toContain('Claude_Monet_Impression-Sunrise_1872.jpg_original')
  })

  it('n’écrit pas l’année quand le nom n’en porte pas', async () => {
    const before = await readImageMetadata(partial)

    await backfillFilenameMetadata(partial, before, writeMetadata)
    const after = await readImageMetadata(partial)

    expect(after.artist).toBe('Derek Fordjour')
    expect(after.title).toBe('Half Mast')
    expect(after.year).toBe('')
  })
})
