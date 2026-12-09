import { describe, it, expect, vi } from 'vitest'
import {
  backfillFilenameMetadata,
  missingFilenameFields
} from '../src/main/filenameBackfill'
import type { ImageMetadata, MetadataChanges } from '../src/shared/types'

const file = '/tmp/Claude_Monet_Impression-Sunrise_1872.jpg'
const empty: ImageMetadata = {
  title: '',
  artist: '',
  collection: '',
  types: [],
  movements: [],
  year: '',
  tags: [],
  favorite: false
}

describe('missingFilenameFields', () => {
  it('propose les trois champs absents', () => {
    expect(missingFilenameFields(file, empty)).toEqual({
      title: 'Impression Sunrise',
      artist: 'Claude Monet',
      year: '1872'
    })
  })

  it('ne remplit que les champs vides', () => {
    expect(
      missingFilenameFields(file, {
        ...empty,
        title: 'Titre existant',
        year: '1900'
      })
    ).toEqual({ artist: 'Claude Monet' })
  })

  it('ne touche à rien quand tout est déjà renseigné', () => {
    expect(
      missingFilenameFields(file, {
        ...empty,
        title: 'Titre',
        artist: 'Artiste',
        year: '1872'
      })
    ).toBeNull()
  })

  it('ignore un nom qui ne suit pas la convention', () => {
    expect(missingFilenameFields('/tmp/Half-Mast.jpg', empty)).toBeNull()
  })

  it('ignore un nom de copie numérique ou textuelle', () => {
    expect(
      missingFilenameFields(
        '/tmp/Claude_Monet_Impression-Sunrise_1872 (1).jpg',
        empty
      )
    ).toBeNull()
    expect(
      missingFilenameFields('/tmp/Claude_Monet_Impression-Sunrise copie.jpg', empty)
    ).toBeNull()
    expect(
      missingFilenameFields('/tmp/Claude_Monet_Impression-Sunrise copy.jpg', empty)
    ).toBeNull()
  })

  it('ignore un suffixe de copie collé par `_` sur un autre segment', () => {
    expect(
      missingFilenameFields('/tmp/Artiste_Titre_1872_copie.jpg', empty)
    ).toBeNull()
    expect(
      missingFilenameFields('/tmp/Artiste_Titre_(1).jpg', empty)
    ).toBeNull()
  })

  it('ne remplit pas l’année quand le nom n’en porte pas', () => {
    expect(missingFilenameFields('/tmp/Derek_Fordjour_Half-Mast.webp', empty)).toEqual({
      title: 'Half Mast',
      artist: 'Derek Fordjour'
    })
  })
})

describe('backfillFilenameMetadata', () => {
  it('écrit une seule fois et rend les métadonnées complétées', async () => {
    const write = vi.fn(async (_file: string, changes: MetadataChanges) => ({
      ...empty,
      ...changes
    }))

    await expect(backfillFilenameMetadata(file, empty, write)).resolves.toMatchObject({
      title: 'Impression Sunrise',
      artist: 'Claude Monet',
      year: '1872'
    })
    expect(write).toHaveBeenCalledWith(file, {
      title: 'Impression Sunrise',
      artist: 'Claude Monet',
      year: '1872'
    })
  })

  it('n’écrit rien quand le fichier est déjà renseigné', async () => {
    const write = vi.fn(async (_file: string, changes: MetadataChanges) => ({
      ...empty,
      ...changes
    }))

    await backfillFilenameMetadata(
      file,
      { ...empty, title: 'Titre', artist: 'Artiste', year: '1872' },
      write
    )

    expect(write).not.toHaveBeenCalled()
  })

  it('n’écrit rien pour un nom de copie ambigu', async () => {
    const write = vi.fn(async (_file: string, changes: MetadataChanges) => ({
      ...empty,
      ...changes
    }))

    await backfillFilenameMetadata(
      '/tmp/Claude_Monet_Impression-Sunrise_1872 (1).jpg',
      empty,
      write
    )
    await backfillFilenameMetadata('/tmp/Artiste_Titre_1872_copie.jpg', empty, write)
    await backfillFilenameMetadata('/tmp/Artiste_Titre_(1).jpg', empty, write)

    expect(write).not.toHaveBeenCalled()
  })

  it('propage l’échec d’écriture', async () => {
    const failure = new Error('disque plein')
    const write = vi.fn(async () => Promise.reject(failure))

    await expect(backfillFilenameMetadata(file, empty, write)).rejects.toBe(failure)
  })
})
