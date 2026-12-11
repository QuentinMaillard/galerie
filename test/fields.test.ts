import { describe, expect, it } from 'vitest'
import {
  MAX_KEYWORD_BYTES,
  booleanKeyword,
  cloneFieldSchema,
  composeKeywords,
  defaultFieldSchema,
  detectUnknownPrefixes,
  keywordBytes,
  keywordFor,
  labelError,
  normalizeFieldSchema,
  planFieldSchemaUpdate,
  slugify,
  splitKeyword,
  splitKeywords
} from '../src/shared/fields'

describe('slugify', () => {
  it('replie accents, casse et ponctuation', () => {
    expect(slugify('Type')).toBe('type')
    expect(slugify('Vu en vrai')).toBe('vu-en-vrai')
    expect(slugify('École de Paris')).toBe('ecole-de-paris')
    expect(slugify('  Ombres & lumières  ')).toBe('ombres-lumieres')
  })

  it('rend une chaîne vide sans lettre ni chiffre', () => {
    expect(slugify('   ')).toBe('')
    expect(slugify('🎨')).toBe('')
  })
})

describe('schéma par défaut', () => {
  it('contient les champs proposés par défaut', () => {
    const schema = defaultFieldSchema()

    expect(schema.custom.map((field) => field.slug)).toEqual([
      'collection',
      'mouvement',
      'type',
      'vu-en-vrai'
    ])
    expect(schema.custom.find((field) => field.slug === 'vu-en-vrai')?.kind).toBe('boolean')
    expect(schema.firstOpenDone).toBe(false)
    expect(schema.refusedTags).toEqual([])
  })

  it('donne les libellés des champs conventionnés', () => {
    expect(defaultFieldSchema().conventional).toEqual({
      title: { label: 'Titre', hidden: false },
      artist: { label: 'Artiste', hidden: false },
      year: { label: 'Année', hidden: false },
      favorite: { label: 'Favori', hidden: false },
      comment: { label: 'Commentaire', hidden: false }
    })
  })
})

describe('normalizeFieldSchema', () => {
  it('ramène un fichier vide aux défauts', () => {
    expect(normalizeFieldSchema({})).toEqual(defaultFieldSchema())
    expect(normalizeFieldSchema(null)).toEqual(defaultFieldSchema())
  })

  it('conserve un champ de base supprimé', () => {
    const schema = normalizeFieldSchema({
      custom: [
        { slug: 'mouvement', label: 'Courant', kind: 'text', order: 7, hidden: true }
      ]
    })

    expect(schema.custom.map((field) => field.slug)).toEqual(['mouvement'])
    const mouvement = schema.custom[0]
    expect(mouvement.label).toBe('Courant')
    expect(mouvement.hidden).toBe(true)
    expect(mouvement.kind).toBe('text')
  })

  it('impose le type d’un champ de base encore présent', () => {
    const schema = normalizeFieldSchema({
      custom: [{ slug: 'vu-en-vrai', label: 'Vu', kind: 'text' }]
    })

    expect(schema.custom[0].kind).toBe('boolean')
  })

  it('écarte les entrées invalides, réservées ou en double', () => {
    const schema = normalizeFieldSchema({
      custom: [
        { slug: 'collection', label: 'Collection' },
        { slug: 'title', label: 'Titre custom' },
        { slug: 'lieu', label: 'Lieu' },
        { slug: 'lieu', label: 'Lieu bis' },
        { slug: '', label: 'Vide' },
        'pas un objet',
        { slug: 'support', label: '  ' }
      ]
    })

    expect(schema.custom.map((field) => field.slug)).toEqual([
      'collection',
      'lieu',
      'support'
    ])
    expect(schema.custom.find((field) => field.slug === 'support')?.label).toBe('support')
  })

  it('normalise le slug stocké, seule clé de lecture des tags', () => {
    const schema = normalizeFieldSchema({
      custom: [
        { slug: ' Collection ', label: 'Collection' },
        { slug: 'École de Paris', label: 'École de Paris' },
        { slug: 'lieu', label: 'Lieu' }
      ]
    })

    expect(schema.custom.map((field) => field.slug)).toEqual([
      'collection',
      'ecole-de-paris',
      'lieu'
    ])
  })

  it('numérote l’ordre de façon contiguë, dans l’ordre du fichier', () => {
    const schema = normalizeFieldSchema({
      custom: [
        { slug: 'zebre', label: 'Zèbre', order: 0 },
        { slug: 'lieu', label: 'Lieu', order: 1 }
      ]
    })

    expect(schema.custom.map((field) => field.order)).toEqual([0, 1])
  })

  it('garde les préférences conventionnées et retombe sur les défauts', () => {
    const schema = normalizeFieldSchema({
      conventional: {
        artist: { label: 'Peintre', hidden: true },
        title: { label: '', hidden: 'oui' }
      }
    })

    expect(schema.conventional.artist).toEqual({ label: 'Peintre', hidden: true })
    expect(schema.conventional.title).toEqual({ label: 'Titre', hidden: false })
  })

  it('nettoie les tags refusés et le drapeau de première ouverture', () => {
    const schema = normalizeFieldSchema({
      refusedTags: [' Type/Huile ', 'Type/Huile', 3, ''],
      firstOpenDone: 'true'
    })

    expect(schema.refusedTags).toEqual(['Type/Huile'])
    expect(schema.firstOpenDone).toBe(false)
  })
})

describe('splitKeyword', () => {
  it('coupe au premier séparateur et slugifie le préfixe', () => {
    expect(splitKeyword('Mouvement/Impressionnisme')).toEqual({
      prefix: 'mouvement',
      value: 'Impressionnisme'
    })
    expect(splitKeyword('Type/Huile/Toile')).toEqual({
      prefix: 'type',
      value: 'Huile/Toile'
    })
    expect(splitKeyword(' MOUVEMENT / École de Paris ')).toEqual({
      prefix: 'mouvement',
      value: 'École de Paris'
    })
  })

  it('ignore un tag sans séparateur ou au préfixe vide', () => {
    expect(splitKeyword('Impressionnisme')).toBeNull()
    expect(splitKeyword('/Impressionnisme')).toBeNull()
    expect(splitKeyword('🎨/valeur')).toBeNull()
  })
})

describe('splitKeywords', () => {
  const schema = defaultFieldSchema()

  it('remplit les champs connus et laisse les autres libres', () => {
    const result = splitKeywords(schema, [
      'Mouvement/Impressionnisme',
      'mouvement/Japonisme',
      'Type/Huile',
      'Impressionnisme',
      'Inconnu/valeur'
    ])

    expect(result.fields).toEqual({
      mouvement: ['Impressionnisme', 'Japonisme'],
      type: ['Huile']
    })
    expect(result.tags).toEqual(['Impressionnisme', 'Inconnu/valeur'])
  })

  it('interprète les booléens et laisse une valeur inconnue en tag libre', () => {
    expect(splitKeywords(schema, ['vu-en-vrai/true']).fields).toEqual({
      'vu-en-vrai': ['true']
    })
    expect(splitKeywords(schema, ['vu-en-vrai/false']).fields).toEqual({})

    // Une valeur qui n'est ni vrai ni faux n'appartient pas au champ : la
    // garder libre évite qu'une écriture voisine l'efface.
    const unknown = splitKeywords(schema, ['vu-en-vrai/peut-être'])
    expect(unknown.fields).toEqual({})
    expect(unknown.tags).toEqual(['vu-en-vrai/peut-être'])
  })

  it('ne prend pas un tag libre pour un champ', () => {
    const result = splitKeywords(schema, ['Vu en vrai'])

    expect(result.fields).toEqual({})
    expect(result.tags).toEqual(['Vu en vrai'])
  })

  it('accepte les champs custom du schéma et ignore un préfixe supprimé', () => {
    const custom = normalizeFieldSchema({
      custom: [{ slug: 'lieu', label: 'Lieu', kind: 'text' }]
    })
    const result = splitKeywords(custom, ['Lieu/Orsay', 'support/Toile'])

    expect(result.fields).toEqual({ lieu: ['Orsay'] })
    expect(result.tags).toEqual(['support/Toile'])
  })

  it('dédoublonne les tags libres sans tenir compte de la casse', () => {
    const result = splitKeywords(schema, ['mer', 'Mer', 'MER'])

    expect(result.tags).toEqual(['mer'])
  })
})

describe('composeKeywords', () => {
  const schema = defaultFieldSchema()

  it('recopie tags libres et champs dans l’ordre du schéma', () => {
    expect(
      composeKeywords(schema, ['mer', 'École/Paris'], {
        type: ['Huile'],
        mouvement: ['Impressionnisme'],
        'vu-en-vrai': ['true']
      })
    ).toEqual([
      'mer',
      'École/Paris',
      'mouvement/Impressionnisme',
      'type/Huile',
      'vu-en-vrai/true'
    ])
  })

  it('conserve les valeurs d’un slug absent du schéma', () => {
    expect(composeKeywords(schema, [], { support: ['Toile'] })).toEqual([
      'support/Toile'
    ])
  })
})

describe('limite de 64 octets', () => {
  it('compte les octets UTF-8 du mot-clé complet', () => {
    expect(keywordBytes('type/Huile')).toBe(10)
    expect(keywordBytes('type/Été')).toBe(10)
    expect(keywordBytes('mouvement/🎨')).toBe(14)
  })

  it('accepte 64 octets et refuse 65', () => {
    const limit = 'type/' + 'a'.repeat(MAX_KEYWORD_BYTES - 5)
    expect(keywordBytes(limit)).toBe(MAX_KEYWORD_BYTES)
    expect(keywordBytes(limit + 'a')).toBe(MAX_KEYWORD_BYTES + 1)
  })

  it('compose les mots-clés texte et booléen', () => {
    expect(keywordFor('mouvement', ' Impressionnisme ')).toBe('mouvement/Impressionnisme')
    expect(booleanKeyword('vu-en-vrai')).toBe('vu-en-vrai/true')
  })
})

describe('labelError', () => {
  const schema = defaultFieldSchema()

  it('accepte un libellé libre', () => {
    expect(labelError(schema, 'Techniques')).toBeNull()
  })

  it('refuse vide, trop long, réservé ou en double', () => {
    expect(labelError(schema, '   ')).not.toBeNull()
    expect(labelError(schema, 'a'.repeat(65))).not.toBeNull()
    expect(labelError(schema, 'Title')).not.toBeNull()
    expect(labelError(schema, 'Type')).not.toBeNull()
  })

  it('juge le doublon après normalisation', () => {
    const withField = normalizeFieldSchema({
      custom: [{ slug: 'ecole-de-paris', label: 'École de Paris' }]
    })
    expect(labelError(withField, 'Ecole de Paris')).not.toBeNull()
  })

  it('laisse un champ garder son propre libellé', () => {
    expect(labelError(schema, 'Type', 'type')).toBeNull()
  })
})

describe('detectUnknownPrefixes', () => {
  const schema = defaultFieldSchema()

  it('ignore les tags libres et les préfixes du schéma', () => {
    expect(
      detectUnknownPrefixes(schema, ['The Wallace Collection', 'Mouvement/Impressionnisme'])
    ).toEqual([])
  })

  it('repère un préfixe inconnu et le normalise', () => {
    expect(detectUnknownPrefixes(schema, ['École/Paris', 'école/Lyon'])).toEqual(['ecole'])
  })

  it('ne retient pas un mot-clé sans valeur après la barre', () => {
    expect(detectUnknownPrefixes(schema, ['/Paris', 'École/'])).toEqual([])
  })
})

describe('cloneFieldSchema', () => {
  it('détache la copie de la source', () => {
    const source = defaultFieldSchema()
    const clone = cloneFieldSchema(source)
    clone.custom[0].label = 'Autre'
    clone.refusedTags.push('test')

    expect(source.custom[0].label).toBe('Collection')
    expect(source.refusedTags).toEqual([])
  })

  it('produit un schéma franchissant l’IPC, même depuis des proxys', () => {
    // Svelte 5 rend l'état sous forme de proxys, que structuredClone refuse :
    // c'est exactement ce qui empêchait l'enregistrement du schéma.
    const source = defaultFieldSchema()
    const proxied = {
      ...source,
      custom: new Proxy(source.custom, {}),
      refusedTags: new Proxy(source.refusedTags, {})
    }

    expect(() => structuredClone(proxied)).toThrow()
    expect(() => structuredClone(cloneFieldSchema(proxied))).not.toThrow()
  })
})

describe('planFieldSchemaUpdate', () => {
  function withCustomLabel(label: string) {
    const draft = defaultFieldSchema()
    draft.custom.push({
      slug: 'techniques',
      label: 'Techniques',
      kind: 'text',
      order: 4,
      hidden: false
    })
    draft.custom[4].label = label
    return draft
  }

  it('renomme un champ custom et expose le préfixe à migrer', () => {
    const original = withCustomLabel('Techniques')
    const draft = withCustomLabel('Procédés')
    draft.custom[4].hidden = true

    const update = planFieldSchemaUpdate(original, draft)

    expect(update.schema.custom[4]).toMatchObject({
      slug: 'procedes',
      label: 'Procédés',
      hidden: true,
      order: 4
    })
    expect(update.renames).toEqual([
      { from: 'techniques', to: 'procedes', label: 'Procédés' }
    ])
    expect(draft.custom[4].slug).toBe('techniques')
  })

  it('garde le slug d’un champ de base même si son libellé change', () => {
    const original = defaultFieldSchema()
    const draft = defaultFieldSchema()
    draft.custom[2].label = 'Technique'

    const update = planFieldSchemaUpdate(original, draft)

    expect(update.schema.custom[2].slug).toBe('type')
    expect(update.renames).toEqual([])
  })

  it('ne migre jamais un champ nouvellement créé', () => {
    const original = defaultFieldSchema()
    const draft = defaultFieldSchema()
    draft.custom.push({
      slug: 'techniques',
      label: 'Techniques',
      kind: 'text',
      order: 4,
      hidden: false
    })
    draft.custom[4].label = 'Procédés'

    const update = planFieldSchemaUpdate(original, draft)

    expect(update.schema.custom[4].slug).toBe('procedes')
    expect(update.renames).toEqual([])
  })

  it('refuse deux champs qui donnent le même slug', () => {
    const draft = defaultFieldSchema()
    draft.custom.push(
      { slug: 'ecole', label: 'École', kind: 'text', order: 4, hidden: false },
      { slug: 'ecole-bis', label: 'ECOLE', kind: 'text', order: 5, hidden: false }
    )

    expect(() => planFieldSchemaUpdate(defaultFieldSchema(), draft)).toThrow(
      'Un champ porte déjà ce nom.'
    )
  })

  it('refuse un libellé vide ou un nom réservé', () => {
    const empty = defaultFieldSchema()
    empty.custom[0].label = '  '
    expect(() => planFieldSchemaUpdate(defaultFieldSchema(), empty)).toThrow(
      'Le libellé ne peut pas être vide.'
    )

    const reserved = defaultFieldSchema()
    reserved.custom.push({
      slug: 'title',
      label: 'Title',
      kind: 'text',
      order: 4,
      hidden: false
    })
    expect(() => planFieldSchemaUpdate(defaultFieldSchema(), reserved)).toThrow(
      'Ce nom est réservé.'
    )
  })

  it('refuse de recréer un champ de base avec un autre type', () => {
    const original = defaultFieldSchema()
    original.custom = original.custom.filter((field) => field.slug !== 'type')
    const draft = cloneFieldSchema(original)
    draft.custom.push({
      slug: 'type',
      label: 'Type',
      kind: 'boolean',
      order: draft.custom.length,
      hidden: false
    })

    expect(() => planFieldSchemaUpdate(original, draft)).toThrow(
      'Le type de ce champ est imposé.'
    )
  })
})
