// Vocabulaire d'un champ custom : valeurs distinctes présentes dans un coffre,
// et transformations pures appliquées à la liste d'une image. Aucune lecture ni
// écriture ici : le processus principal orchestre les fichiers.
import {
  MAX_KEYWORD_BYTES,
  keywordBytes,
  keywordFor,
  type FieldSchema
} from './fields'
import { compareText, normalizeText } from './text'

export interface FieldValue {
  value: string
  // Nombre d'œuvres qui portent la valeur (une œuvre compte une fois).
  count: number
}

// `lists` reçoit les valeurs de chaque image ; une valeur répétée dans une même
// image ne compte qu'une fois.
export function countFieldValues(lists: Iterable<readonly string[]>): FieldValue[] {
  const buckets = new Map<string, FieldValue>()

  for (const values of lists) {
    const seen = new Set<string>()
    for (const raw of values) {
      const value = raw.trim()
      const key = normalizeText(value)
      if (!key || seen.has(key)) {
        continue
      }
      seen.add(key)
      const bucket = buckets.get(key)
      if (bucket) {
        bucket.count += 1
      } else {
        buckets.set(key, { value, count: 1 })
      }
    }
  }

  return [...buckets.values()].sort((a, b) => compareText(a.value, b.value))
}

// Rend la même liste (même référence) si la valeur est absente : l'appelant
// sait alors qu'aucune écriture n'est nécessaire.
export function replaceFieldValue(
  values: readonly string[],
  from: string,
  to: string
): readonly string[] {
  const target = normalizeText(from)
  if (!values.some((value) => normalizeText(value) === target)) {
    return values
  }
  const replacement = to.trim()
  const next: string[] = []
  const seen = new Set<string>()
  for (const value of values) {
    const candidate = normalizeText(value) === target ? replacement : value
    const key = normalizeText(candidate)
    if (!key || seen.has(key)) {
      continue
    }
    seen.add(key)
    next.push(candidate)
  }
  return next
}

export function removeFieldValue(
  values: readonly string[],
  value: string
): readonly string[] {
  const target = normalizeText(value)
  if (!values.some((candidate) => normalizeText(candidate) === target)) {
    return values
  }
  return values.filter((candidate) => normalizeText(candidate) !== target)
}

// Les mêmes bornes qu'une saisie de champ : vide, booléen et dépassement sont
// refusés avant toute écriture.
export function fieldValueError(
  schema: FieldSchema,
  slug: string,
  value: string
): string | null {
  const field = schema.custom.find((candidate) => candidate.slug === slug)
  if (!field) {
    return 'Champ inconnu.'
  }
  if (field.kind !== 'text') {
    return 'Ce champ n’a pas de valeurs à éditer.'
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return 'La valeur ne peut pas être vide.'
  }
  if (keywordBytes(keywordFor(slug, trimmed)) > MAX_KEYWORD_BYTES) {
    return `La valeur dépasse ${MAX_KEYWORD_BYTES} octets, préfixe compris.`
  }
  return null
}
