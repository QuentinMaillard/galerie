import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  RENAME_TRIGGER_FIELDS,
  RenameCollisionError,
  canonicalFilename,
  renameToMatchMetadata,
  triggersRename
} from '../src/main/renameImage'

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'galerie-rename-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('triggersRename', () => {
  it('déclenche pour chacun des champs qui composent le nom', () => {
    expect(RENAME_TRIGGER_FIELDS).toEqual(['title', 'artist', 'year'])
    expect(triggersRename({ title: 'T' })).toBe(true)
    expect(triggersRename({ artist: 'A' })).toBe(true)
    expect(triggersRename({ year: '1900' })).toBe(true)
  })

  it('ignore les champs qui ne composent pas le nom', () => {
    expect(triggersRename({ collection: 'C', types: ['peinture'], tags: ['x'] })).toBe(
      false
    )
  })
})

describe('canonicalFilename', () => {
  it('joint artiste, titre et année avec des tirets du bas', () => {
    expect(
      canonicalFilename(
        { artist: 'Claude Monet', title: 'Impression Sunrise', year: '1872' },
        '.jpg'
      )
    ).toBe('Claude-Monet_Impression-Sunrise_1872.jpg')
  })

  it('omet l’année vide et nettoie les caractères interdits', () => {
    expect(
      canonicalFilename(
        { artist: 'Jean-Paul Sartre', title: 'Les Mots : essai', year: '' },
        '.jpeg'
      )
    ).toBe('Jean-Paul-Sartre_Les-Mots-essai.jpeg')
  })

  it('remplace les tirets du bas internes pour ne pas casser les champs', () => {
    expect(
      canonicalFilename({ artist: 'A_B', title: 'C_D', year: '1900' }, '.png')
    ).toBe('A-B_C-D_1900.png')
  })

  it('ne renomme pas sans artiste ou sans titre', () => {
    expect(canonicalFilename({ artist: '', title: 'T', year: '1900' }, '.jpg')).toBeNull()
    expect(canonicalFilename({ artist: 'A', title: '   ', year: '1900' }, '.jpg')).toBeNull()
  })

  it('ignore une année qui n’est pas un millésime', () => {
    expect(
      canonicalFilename({ artist: 'A', title: 'T', year: 'vers 1900' }, '.jpg')
    ).toBe('A_T.jpg')
  })
})

describe('renameToMatchMetadata', () => {
  it('renomme dans le même dossier et rend le nouveau chemin', async () => {
    const source = join(dir, 'ancien.jpg')
    await writeFile(source, 'image')

    const target = await renameToMatchMetadata(source, {
      artist: 'Claude Monet',
      title: 'Impression Sunrise',
      year: '1872'
    })

    expect(target).toBe(join(dir, 'Claude-Monet_Impression-Sunrise_1872.jpg'))
    expect(await readdir(dir)).toEqual(['Claude-Monet_Impression-Sunrise_1872.jpg'])
  })

  it('ne touche pas un nom déjà conforme', async () => {
    const source = join(dir, 'Claude-Monet_Impression-Sunrise_1872.jpg')
    await writeFile(source, 'image')

    await expect(
      renameToMatchMetadata(source, {
        artist: 'Claude Monet',
        title: 'Impression Sunrise',
        year: '1872'
      })
    ).resolves.toBeNull()
    expect(await readdir(dir)).toEqual(['Claude-Monet_Impression-Sunrise_1872.jpg'])
  })

  it('refuse d’écraser un fichier existant', async () => {
    const source = join(dir, 'ancien.jpg')
    const existing = join(dir, 'A_T.jpg')
    await writeFile(source, 'source')
    await writeFile(existing, 'autre')

    await expect(
      renameToMatchMetadata(source, { artist: 'A', title: 'T', year: '' })
    ).rejects.toBeInstanceOf(RenameCollisionError)
    expect((await readdir(dir)).sort()).toEqual(['A_T.jpg', 'ancien.jpg'])
  })

  it('gère un changement de casse sans perdre le fichier', async () => {
    const source = join(dir, 'a_t.jpg')
    await writeFile(source, 'image')

    const target = await renameToMatchMetadata(source, {
      artist: 'A',
      title: 'T',
      year: ''
    })

    expect(target).toBe(join(dir, 'A_T.jpg'))
    expect(await readdir(dir)).toEqual(['A_T.jpg'])
  })

  it('propage l’échec de renommage', async () => {
    const source = join(dir, 'ancien.jpg')
    await writeFile(source, 'image')
    // Un dossier cible inexistant rend le renommage impossible.
    await rm(dir, { recursive: true, force: true })

    await expect(
      renameToMatchMetadata(source, { artist: 'A', title: 'T', year: '' })
    ).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
