import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LibraryIndex } from '../src/main/libraryIndex'

let dir: string
let file: string
const folder = '/art'

function entry(path: string, overrides: Partial<Parameters<LibraryIndex['reconcile']>[1][number]> = {}) {
  return {
    id: path,
    path,
    size: 1000,
    mtimeMs: 1_800_000_000_000,
    birthtimeMs: 1_700_000_000_000,
    ...overrides
  }
}

const metadata = {
  title: 'Nuit étoilée',
  artist: 'Van Gogh',
  year: '1889',
  favorite: false,
  comment: '',
  tags: ['nuit', 'ciel'],
  fields: { type: ['Peinture'], mouvement: ['Post-impressionnisme'] }
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'galerie-index-'))
  file = join(dir, 'index.json')
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('LibraryIndex', () => {
  it('date un nouveau fichier avec sa date de création', () => {
    const dates = new LibraryIndex(file).reconcile(folder, [entry('/art/a.jpg')])

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('conserve la première détection quand le même chemin revient', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    const dates = index.reconcile(
      folder,
      [entry('/art/a.jpg', { birthtimeMs: 1_950_000_000_000, mtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('suit un fichier déplacé grâce à sa taille et son mtime', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/salle/a.jpg')])
    const dates = index.reconcile(
      folder,
      [entry('/art/autre/a.jpg', { birthtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )

    expect(dates.get('/art/autre/a.jpg')).toBe(1_700_000_000_000)
    expect(dates.size).toBe(1)
  })

  it('ne confond pas deux fichiers de même taille et même mtime', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg')])

    const dates = index.reconcile(
      folder,
      [
        entry('/art/x.jpg', { birthtimeMs: 1_950_000_000_000 }),
        entry('/art/y.jpg', { birthtimeMs: 1_950_000_000_000 })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/x.jpg')).toBe(1_950_000_000_000)
    expect(dates.get('/art/y.jpg')).toBe(1_950_000_000_000)
  })

  it('ne laisse pas un fichier déplacé voler la date du fichier resté au même chemin', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg')])

    const dates = index.reconcile(
      folder,
      [
        entry('/art/a.jpg'),
        entry('/art/b.jpg'),
        entry('/art/c.jpg', { birthtimeMs: 1_950_000_000_000 })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
    expect(dates.get('/art/b.jpg')).toBe(1_700_000_000_000)
    expect(dates.get('/art/c.jpg')).toBe(1_950_000_000_000)
  })

  it('utilise la première détection si la date système est future', () => {
    const dates = new LibraryIndex(file).reconcile(
      folder,
      [entry('/art/a.jpg', { birthtimeMs: 2_000_000_000_000 })],
      1_900_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_900_000_000_000)
  })

  it('relit l’index au démarrage suivant', () => {
    new LibraryIndex(file).reconcile(folder, [entry('/art/a.jpg')])
    const dates = new LibraryIndex(file).reconcile(
      folder,
      [entry('/art/a.jpg', { birthtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('isole les dossiers', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    const dates = index.reconcile('/autre', [entry('/autre/a.jpg')], 1_960_000_000_000)

    expect(dates.get('/autre/a.jpg')).toBe(1_700_000_000_000)
  })

  it('tolère un index corrompu sans échouer', () => {
    writeFileSync(file, '{ pas du json')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const dates = new LibraryIndex(file).reconcile(folder, [entry('/art/a.jpg')])

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
    expect(warn).toHaveBeenCalled()
  })

  it('prune les fichiers disparus', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg', { size: 2000 })])
    const dates = index.reconcile(folder, [entry('/art/a.jpg')])

    expect(dates.size).toBe(1)
    const reloaded = new LibraryIndex(file).reconcile(
      folder,
      [entry('/art/b.jpg', { size: 2000, birthtimeMs: 1_950_000_000_000 })],
      1_960_000_000_000
    )
    expect(reloaded.get('/art/b.jpg')).toBe(1_950_000_000_000)
  })

  it('conserve la date au même chemin quand la taille change', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    const dates = index.reconcile(
      folder,
      [
        entry('/art/a.jpg', {
          size: 2000,
          birthtimeMs: 1_950_000_000_000,
          mtimeMs: 1_950_000_000_000
        })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('suit un renommage sans perdre la date, même si la taille change', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/ancien.jpg')])
    index.move(folder, '/art/ancien.jpg', '/art/nouveau.jpg', '/art/nouveau.jpg')

    const dates = new LibraryIndex(file).reconcile(
      folder,
      [
        entry('/art/nouveau.jpg', {
          size: 1200,
          mtimeMs: 1_900_000_000_000,
          birthtimeMs: 1_950_000_000_000
        })
      ],
      1_960_000_000_000
    )

    expect(dates.get('/art/nouveau.jpg')).toBe(1_700_000_000_000)
    expect(dates.size).toBe(1)
  })

  it('ignore un renommage dont le chemin source est inconnu', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])

    expect(() =>
      index.move(folder, '/art/inconnu.jpg', '/art/nouveau.jpg', '/art/nouveau.jpg')
    ).not.toThrow()
    const dates = index.reconcile(folder, [entry('/art/a.jpg')])
    expect(dates.get('/art/a.jpg')).toBe(1_700_000_000_000)
  })

  it('conserve les métadonnées quand le fichier n’a pas changé', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    index.rememberMetadata(folder, entry('/art/a.jpg'), metadata)
    index.flush()

    const reloaded = new LibraryIndex(file)
    reloaded.reconcile(folder, [entry('/art/a.jpg')])

    expect(reloaded.metadataMap(folder).get('/art/a.jpg')).toEqual(metadata)
  })

  it('invalide les métadonnées quand la taille ou le mtime change', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    index.rememberMetadata(folder, entry('/art/a.jpg'), metadata)

    index.reconcile(folder, [entry('/art/a.jpg', { size: 2000 })])
    expect(index.metadataMap(folder).size).toBe(0)

    index.rememberMetadata(folder, entry('/art/a.jpg', { size: 2000 }), metadata)
    index.reconcile(folder, [entry('/art/a.jpg', { size: 2000, mtimeMs: 1_900_000_000_000 })])
    expect(index.metadataMap(folder).size).toBe(0)
  })

  it('fait suivre les métadonnées à un fichier déplacé', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg', { id: 'id-a' })])
    index.rememberMetadata(folder, entry('/art/a.jpg', { id: 'id-a' }), metadata)

    index.reconcile(folder, [entry('/art/b.jpg', { id: 'id-b' })])

    expect(index.metadataMap(folder).get('id-b')).toEqual(metadata)
    expect(index.metadataMap(folder).has('id-a')).toBe(false)
  })

  it('ne relit que les fichiers sans métadonnées', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg')])
    // `rememberMetadataBatch` marque le remplissage comme réussi, comme le
    // warmup : seul le fichier jamais traité doit être relu.
    index.rememberMetadataBatch(folder, [{ file: entry('/art/a.jpg'), metadata, backfilled: true }])

    expect(index.missingMetadata(folder, [entry('/art/a.jpg'), entry('/art/b.jpg')])).toEqual([
      entry('/art/b.jpg')
    ])
  })

  it('ne retraite pas un fichier dont le remplissage a déjà été tenté', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    index.rememberMetadataBatch(folder, [{ file: entry('/art/a.jpg'), metadata, backfilled: true }])

    expect(index.missingMetadata(folder, [entry('/art/a.jpg')])).toEqual([])
  })

  it('retraite un fichier lu avant l’introduction du remplissage', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    // Ancien index : métadonnées présentes, aucune trace de remplissage.
    index.rememberMetadata(folder, entry('/art/a.jpg'), metadata)

    expect(index.missingMetadata(folder, [entry('/art/a.jpg')])).toEqual([
      entry('/art/a.jpg')
    ])

    index.rememberMetadataBatch(folder, [{ file: entry('/art/a.jpg'), metadata, backfilled: true }])
    expect(index.missingMetadata(folder, [entry('/art/a.jpg')])).toEqual([])
  })

  it('ne marque pas un remplissage échoué et le retente', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])

    index.rememberMetadataBatch(folder, [
      { file: entry('/art/a.jpg'), metadata, backfilled: false }
    ])

    expect(index.missingMetadata(folder, [entry('/art/a.jpg')])).toEqual([
      entry('/art/a.jpg')
    ])

    index.rememberMetadataBatch(folder, [
      { file: entry('/art/a.jpg'), metadata, backfilled: true }
    ])

    expect(index.missingMetadata(folder, [entry('/art/a.jpg')])).toEqual([])
  })

  it('conserve la trace de remplissage au rechargement', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg')])
    index.rememberMetadataBatch(folder, [{ file: entry('/art/a.jpg'), metadata, backfilled: true }])
    index.flush()

    const reloaded = new LibraryIndex(file)
    reloaded.reconcile(folder, [entry('/art/a.jpg')])

    expect(reloaded.missingMetadata(folder, [entry('/art/a.jpg')])).toEqual([])
  })

  it('fait suivre les métadonnées à un renommage, sous le nouvel id', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/ancien.jpg', { id: 'ancien' })])
    index.rememberMetadata(folder, entry('/art/ancien.jpg', { id: 'ancien' }), metadata)

    index.move(folder, '/art/ancien.jpg', '/art/nouveau.jpg', 'nouveau')

    expect(index.metadataMap(folder).get('nouveau')).toEqual(metadata)
    expect(index.metadataMap(folder).has('ancien')).toBe(false)
  })

  it('garde l’ancienne identité lisible après un déplacement', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/ancien.jpg', { id: 'ancien' })])
    // Le watcher garde cette référence pour annoncer l'ancien id au renderer.
    const before = index.findByPath(folder, '/art/ancien.jpg')

    index.move(folder, '/art/ancien.jpg', '/art/nouveau.jpg', 'nouveau')

    expect(before).toMatchObject({ path: '/art/ancien.jpg', id: 'ancien' })
    expect(index.findByPath(folder, '/art/ancien.jpg')).toBeUndefined()
    expect(index.findByPath(folder, '/art/nouveau.jpg')?.id).toBe('nouveau')
  })

  it('tolère un ancien index sans id ni métadonnées', () => {
    writeFileSync(
      file,
      JSON.stringify({
        folders: {
          [folder]: [
            {
              path: '/art/a.jpg',
              size: 1000,
              mtimeMs: 1_800_000_000_000,
              addedAt: 123
            }
          ]
        }
      })
    )

    const index = new LibraryIndex(file)
    const dates = index.reconcile(folder, [entry('/art/a.jpg', { id: 'id-a' })])

    expect(dates.get('/art/a.jpg')).toBe(123)
    expect(index.metadataMap(folder).size).toBe(0)
  })

  it('rafraîchit l’empreinte d’un favori sans perdre les métadonnées', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg', { id: 'id-a' })])
    index.rememberMetadata(folder, entry('/art/a.jpg', { id: 'id-a' }), metadata)

    // Une bascule de favori change la taille sans toucher au reste du fichier.
    index.refreshFile(folder, entry('/art/a.jpg', { id: 'id-a', size: 1200 }), true)
    index.reconcile(folder, [entry('/art/a.jpg', { id: 'id-a', size: 1200 })])

    expect(index.metadataMap(folder).get('id-a')).toEqual({ ...metadata, favorite: true })
  })

  it('accepte une écriture autoritaire malgré une empreinte différente', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg', { id: 'id-a' })])

    // Après exiftool, la taille a changé : l'écriture fait autorité et doit
    // remplacer l'entrée du scan, pas être ignorée comme un lot de warmup.
    index.rememberMetadata(
      folder,
      entry('/art/a.jpg', { id: 'id-a', size: 1200 }),
      { ...metadata, title: 'Frais' }
    )

    expect(index.metadataMap(folder).get('id-a')?.title).toBe('Frais')
  })

  it('applique les métadonnées par lot et rend les chemins acceptés', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg')])

    const accepted = index.rememberMetadataBatch(folder, [
      { file: entry('/art/a.jpg'), metadata, backfilled: true },
      { file: entry('/art/b.jpg'), metadata: { ...metadata, title: 'Autre' }, backfilled: true }
    ])

    expect(accepted).toEqual(new Set(['/art/a.jpg', '/art/b.jpg']))
    expect(index.metadataMap(folder).get('/art/a.jpg')).toEqual(metadata)
    expect(index.metadataMap(folder).get('/art/b.jpg')?.title).toBe('Autre')
  })

  it('ignore un lot de warmup périmé par une écriture concurrente', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg', { id: 'id-a' })])
    // L'écriture a déjà rafraîchi l'empreinte (taille 1200)…
    index.refreshFile(folder, entry('/art/a.jpg', { id: 'id-a', size: 1200 }))
    index.rememberMetadata(
      folder,
      entry('/art/a.jpg', { id: 'id-a', size: 1200 }),
      { ...metadata, title: 'Frais' }
    )

    // …et une lecture commencée avant elle revient avec l'ancienne empreinte.
    const accepted = index.rememberMetadataBatch(folder, [
      {
        file: entry('/art/a.jpg', { id: 'id-a', size: 1000 }),
        metadata: { ...metadata, title: 'Périmé' }, backfilled: true
      }
    ])

    expect(accepted.size).toBe(0)
    expect(index.metadataMap(folder).get('id-a')?.title).toBe('Frais')
  })

  it('conserve les entrées absentes d’un scan partiel, avec leur date', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg'), entry('/art/b.jpg', { size: 2000 })])
    index.rememberMetadata(folder, entry('/art/b.jpg', { size: 2000 }), metadata)

    const dates = index.reconcile(folder, [entry('/art/a.jpg')], undefined, false)

    expect(dates.size).toBe(1)
    const kept = index.findByPath(folder, '/art/b.jpg')
    expect(kept?.addedAt).toBe(1_700_000_000_000)
    expect(kept?.metadata).toEqual(metadata)
    expect(index.findByPath(folder, '/art/a.jpg')).toBeDefined()
  })

  it('retrouve une œuvre par chemin ou par empreinte unique', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [
      entry('/art/a.jpg', { id: 'id-a' }),
      entry('/art/b.jpg', { id: 'id-b', size: 2000 })
    ])

    expect(index.findByPath(folder, '/art/a.jpg')?.id).toBe('id-a')
    expect(index.findByFingerprint(folder, 2000, 1_800_000_000_000)?.id).toBe('id-b')
    expect(index.findByFingerprint(folder, 2000, 1_800_000_000_000, '/art/b.jpg')).toBeNull()
  })

  it('met à jour une œuvre surveillée sans perdre sa date ni ses métadonnées', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg', { id: 'id-a' })])
    index.rememberMetadata(folder, entry('/art/a.jpg', { id: 'id-a' }), metadata)

    const watched = index.rememberWatched(
      folder,
      entry('/art/a.jpg', { id: 'id-a', size: 1200 }),
      { ...metadata, title: 'Frais' },
      1_900_000_000_000
    )

    expect(watched.addedAt).toBe(1_700_000_000_000)
    expect(index.findByPath(folder, '/art/a.jpg')?.metadata?.title).toBe('Frais')
  })

  it('ne marque pas comme remplie une métadonnée seulement relue', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [])
    const fileEntry = entry('/art/a.jpg', { id: 'id-a' })

    index.rememberWatched(folder, fileEntry, metadata, 1_960_000_000_000)

    expect(index.missingMetadata(folder, [fileEntry])).toEqual([fileEntry])

    index.rememberWatched(folder, fileEntry, metadata, 1_960_000_000_000, true)

    expect(index.missingMetadata(folder, [fileEntry])).toEqual([])
  })

  it('ajoute une œuvre surveillée à sa date de création puis la retire', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [])

    const watched = index.rememberWatched(
      folder,
      entry('/art/nouveau.jpg', {
        id: 'id-nouveau',
        birthtimeMs: 1_950_000_000_000,
        mtimeMs: 1_950_000_000_000
      }),
      metadata,
      1_960_000_000_000
    )

    expect(watched.addedAt).toBe(1_950_000_000_000)
    expect(index.metadataMap(folder).get('id-nouveau')).toEqual(metadata)
    expect(index.removeByPath(folder, '/art/nouveau.jpg')).toBe('id-nouveau')
    expect(index.findByPath(folder, '/art/nouveau.jpg')).toBeUndefined()
    expect(index.removeByPath(folder, '/art/nouveau.jpg')).toBeNull()
  })

  it('écarte une métadonnée corrompue sans perdre la date d’ajout', () => {
    writeFileSync(
      file,
      JSON.stringify({
        folders: {
          [folder]: [
            {
              id: 'id-a',
              path: '/art/a.jpg',
              size: 1000,
              mtimeMs: 1_800_000_000_000,
              addedAt: 123,
              backfilled: true,
              metadata: { title: 42 }
            }
          ]
        }
      })
    )

    const index = new LibraryIndex(file)
    const fileEntry = entry('/art/a.jpg', { id: 'id-a' })
    const dates = index.reconcile(folder, [fileEntry])

    expect(dates.get('/art/a.jpg')).toBe(123)
    expect(index.metadataMap(folder).size).toBe(0)
    // La trace de remplissage tombe avec la métadonnée : le warmup relira.
    expect(index.missingMetadata(folder, [fileEntry])).toEqual([fileEntry])
  })

  it('écarte un ancien format de métadonnées et le fera relire', () => {
    writeFileSync(
      file,
      JSON.stringify({
        folders: {
          [folder]: [
            {
              id: 'id-a',
              path: '/art/a.jpg',
              size: 1000,
              mtimeMs: 1_800_000_000_000,
              addedAt: 123,
              backfilled: true,
              metadata: {
                title: 'Ancien',
                artist: 'Artiste',
                collection: '',
                types: ['Peinture'],
                movements: ['Baroque'],
                year: '1900',
                tags: [],
                favorite: false
              }
            }
          ]
        }
      })
    )

    const index = new LibraryIndex(file)
    const fileEntry = entry('/art/a.jpg', { id: 'id-a' })
    index.reconcile(folder, [fileEntry])

    expect(index.metadataMap(folder).size).toBe(0)
    expect(index.missingMetadata(folder, [fileEntry])).toEqual([fileEntry])
  })

  it('rend les dimensions d’un fichier inchangé et les oublie s’il change', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg', { width: 800, height: 600 })])
    const dimensions = index.dimensionsLookup(folder)

    expect(dimensions('/art/a.jpg', 1000, 1_800_000_000_000)).toEqual({
      width: 800,
      height: 600
    })
    expect(dimensions('/art/a.jpg', 1001, 1_800_000_000_000)).toBeUndefined()
    expect(dimensions('/art/b.jpg', 1000, 1_800_000_000_000)).toBeUndefined()

    // Les dimensions traversent un rechargement : un coffre rouvert après
    // redémarrage évite aussi le décodage.
    expect(
      new LibraryIndex(file).dimensionsLookup(folder)(
        '/art/a.jpg',
        1000,
        1_800_000_000_000
      )
    ).toEqual({ width: 800, height: 600 })
  })

  it('ne réutilise pas des dimensions nulles laissées par une lecture en échec', () => {
    const index = new LibraryIndex(file)
    index.reconcile(folder, [entry('/art/a.jpg', { width: 0, height: 0 })])

    expect(
      index.dimensionsLookup(folder)('/art/a.jpg', 1000, 1_800_000_000_000)
    ).toBeUndefined()
  })
})
