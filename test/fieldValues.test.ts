import { describe, expect, it } from 'vitest'
import { defaultFieldSchema } from '../src/shared/fields'
import {
  countFieldValues,
  fieldValueError,
  removeFieldValue,
  replaceFieldValue
} from '../src/shared/fieldValues'

describe('countFieldValues', () => {
  it('compte chaque œuvre une fois et trie alphabétiquement', () => {
    expect(
      countFieldValues([
        ['Impressionnisme', 'Romantisme'],
        ['impressionnisme', 'impressionnisme'],
        ['École de Paris']
      ])
    ).toEqual([
      { value: 'École de Paris', count: 1 },
      { value: 'Impressionnisme', count: 2 },
      { value: 'Romantisme', count: 1 }
    ])
  })

  it('ignore les valeurs vides', () => {
    expect(countFieldValues([['  '], []])).toEqual([])
  })
})

describe('replaceFieldValue', () => {
  it('remplace sans tenir compte de la casse ni des accents', () => {
    expect(replaceFieldValue(['École', 'Salon'], 'ecole', 'École de Paris')).toEqual([
      'École de Paris',
      'Salon'
    ])
  })

  it('rend la même liste quand la valeur est absente', () => {
    const values = ['Salon']
    expect(replaceFieldValue(values, 'École', 'École de Paris')).toBe(values)
  })

  it('ne garde qu’une valeur quand le remplacement rejoint une orthographe voisine', () => {
    expect(
      replaceFieldValue(['impressionnisme', 'Impressionnisme'], 'impressionnisme', 'Romantisme')
    ).toEqual(['Romantisme'])
  })
})

describe('removeFieldValue', () => {
  it('retire toutes les orthographes équivalentes', () => {
    expect(removeFieldValue(['École', 'ecole', 'Salon'], 'ECOLE')).toEqual(['Salon'])
  })

  it('rend la même liste quand la valeur est absente', () => {
    const values = ['Salon']
    expect(removeFieldValue(values, 'École')).toBe(values)
  })
})

describe('fieldValueError', () => {
  const schema = defaultFieldSchema()

  it('accepte une valeur ordinaire', () => {
    expect(fieldValueError(schema, 'mouvement', 'Impressionnisme')).toBeNull()
  })

  it('refuse le vide, un champ inconnu ou booléen', () => {
    expect(fieldValueError(schema, 'mouvement', '  ')).toBe(
      'La valeur ne peut pas être vide.'
    )
    expect(fieldValueError(schema, 'inconnu', 'Paris')).toBe('Champ inconnu.')
    expect(fieldValueError(schema, 'vu-en-vrai', 'true')).toBe(
      'Ce champ n’a pas de valeurs à éditer.'
    )
  })

  it('refuse un mot-clé complet de plus de 64 octets', () => {
    expect(fieldValueError(schema, 'mouvement', 'a'.repeat(55))).not.toBeNull()
    expect(fieldValueError(schema, 'mouvement', 'a'.repeat(54))).toBeNull()
  })
})
