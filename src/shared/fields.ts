// Modèle des champs d'un coffre : les valeurs vivent dans les métadonnées de
// chaque image, mais les noms, les types et la visibilité vivent dans le schéma
// du coffre (`.galerie/fields.json`). Ce module ne fait que du calcul pur : il
// ne lit ni n'écrit aucun fichier, et se teste sans Electron.

export type FieldKind = 'text' | 'boolean'

export interface CustomField {
  // Préfixe stable des tags : minuscules, tirets, accents repliés.
  slug: string
  // Libellé affiché, renommable sans toucher aux fichiers.
  label: string
  kind: FieldKind
  order: number
  hidden: boolean
}

export type ConventionalFieldKey =
  | 'title'
  | 'artist'
  | 'year'
  | 'favorite'
  | 'comment'

export interface ConventionalField {
  label: string
  hidden: boolean
}

export interface FieldSchema {
  version: 1
  custom: CustomField[]
  conventional: Record<ConventionalFieldKey, ConventionalField>
  // Tags détectés refusés à la première ouverture : la question ne revient pas.
  refusedTags: string[]
  firstOpenDone: boolean
}

// Un mot-clé complet tient dans 64 octets UTF-8, préfixe et barre compris.
export const MAX_KEYWORD_BYTES = 64
export const MAX_LABEL_LENGTH = 64

// Un champ custom ne peut pas usurper un champ conventionné ni un nom réservé.
export const RESERVED_SLUGS: readonly string[] = [
  'title',
  'artist',
  'year',
  'favorite',
  'comment',
  'version'
]

// Champs proposés par défaut : renommables, masquables et supprimables comme
// les autres. Leur slug reste stable (filtres et tri « Type »/« Mouvement »),
// même si le libellé change.
const BASE_FIELDS: readonly CustomField[] = [
  { slug: 'collection', label: 'Collection', kind: 'text', order: 0, hidden: false },
  { slug: 'mouvement', label: 'Mouvement', kind: 'text', order: 1, hidden: false },
  { slug: 'type', label: 'Type', kind: 'text', order: 2, hidden: false },
  { slug: 'vu-en-vrai', label: 'Vu en vrai', kind: 'boolean', order: 3, hidden: false }
]

export const BASE_SLUGS: ReadonlySet<string> = new Set(
  BASE_FIELDS.map((field) => field.slug)
)

// Le type d'un champ de base est imposé : « Vu en vrai » reste un booléen,
// même si un brouillon tente de le recréer en texte ou l'inverse.
export function baseFieldKind(slug: string): FieldKind | null {
  return BASE_FIELDS.find((field) => field.slug === slug)?.kind ?? null
}

const DEFAULT_CONVENTIONAL: Record<ConventionalFieldKey, ConventionalField> = {
  title: { label: 'Titre', hidden: false },
  artist: { label: 'Artiste', hidden: false },
  year: { label: 'Année', hidden: false },
  favorite: { label: 'Favori', hidden: false },
  comment: { label: 'Commentaire', hidden: false }
}

export const CONVENTIONAL_KEYS: readonly ConventionalFieldKey[] = [
  'title',
  'artist',
  'year',
  'favorite',
  'comment'
]

export function defaultFieldSchema(): FieldSchema {
  return {
    version: 1,
    custom: BASE_FIELDS.map((field) => ({ ...field })),
    conventional: cloneConventional(DEFAULT_CONVENTIONAL),
    refusedTags: [],
    firstOpenDone: false
  }
}

function cloneConventional(
  source: Record<ConventionalFieldKey, ConventionalField>
): Record<ConventionalFieldKey, ConventionalField> {
  const copy = {} as Record<ConventionalFieldKey, ConventionalField>
  for (const key of CONVENTIONAL_KEYS) {
    copy[key] = { ...source[key] }
  }
  return copy
}

// Slug stable : accents repliés, minuscules, tout ce qui n'est ni lettre ni
// chiffre devient un tiret. Une valeur vide n'est jamais un slug valide.
export function slugify(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function keywordBytes(keyword: string): number {
  return new TextEncoder().encode(keyword).length
}

// Un mot-clé préfixé se coupe au premier « / » : le reste appartient à la
// valeur, qui conserve casse, accents, espaces et emojis.
export function splitKeyword(keyword: string): { prefix: string; value: string } | null {
  const trimmed = keyword.trim()
  const slash = trimmed.indexOf('/')
  if (slash <= 0) {
    return null
  }
  const prefix = slugify(trimmed.slice(0, slash))
  if (!prefix) {
    return null
  }
  return { prefix, value: trimmed.slice(slash + 1).trim() }
}

// Schéma sans champ custom : lecture nue, utile quand aucun schéma de coffre
// n'est disponible (tests, bascule de favori). Tout mot-clé reste alors libre.
export const EMPTY_FIELD_SCHEMA: FieldSchema = {
  ...defaultFieldSchema(),
  custom: [],
  firstOpenDone: true
}

export function keywordFor(slug: string, value: string): string {
  return `${slug}/${value.trim()}`
}

// `true` s'écrit ; `false` se traduit par l'absence du tag.
export function booleanKeyword(slug: string): string {
  return `${slug}/true`
}

export function isBooleanTrue(value: string): boolean {
  return value.trim().toLowerCase() === 'true'
}

export function isBooleanFalse(value: string): boolean {
  return value.trim().toLowerCase() === 'false'
}

// Les tags préfixés connus du schéma alimentent les champs ; tout le reste,
// préfixe inconnu compris, reste un tag libre, affiché tel quel.
export function splitKeywords(
  schema: FieldSchema,
  keywords: readonly string[]
): { tags: string[]; fields: Record<string, string[]> } {
  const bySlug = new Map(schema.custom.map((field) => [field.slug, field]))
  const tags: string[] = []
  const fields: Record<string, string[]> = {}
  const seen = new Set<string>()

  const pushFreeTag = (tag: string): void => {
    const key = tag.toLowerCase()
    if (tag && !seen.has(key)) {
      seen.add(key)
      tags.push(tag)
    }
  }

  for (const keyword of keywords) {
    const trimmed = keyword.trim()
    const parts = splitKeyword(trimmed)
    const field = parts ? bySlug.get(parts.prefix) : undefined
    if (!parts || !field || !parts.value) {
      // Un tag libre reste libre, même s'il ressemble à un préfixe.
      pushFreeTag(trimmed)
      continue
    }

    // Une valeur booléenne inconnue n'est pas une valeur du champ : elle reste
    // un tag libre, pour qu'une écriture voisine ne la détruise pas.
    let values: string[] | null
    if (field.kind === 'boolean') {
      values = isBooleanTrue(parts.value)
        ? ['true']
        : isBooleanFalse(parts.value)
          ? []
          : null
    } else {
      values = [parts.value]
    }
    if (values === null) {
      pushFreeTag(trimmed)
      continue
    }
    if (values.length === 0) {
      continue
    }

    const current = fields[field.slug] ?? []
    const lower = values[0].toLowerCase()
    if (!current.some((value) => value.toLowerCase() === lower)) {
      fields[field.slug] = [...current, ...values]
    }
  }

  return { tags, fields }
}

// Reconstruit les mots-clés à écrire : les tags libres d'abord, puis les
// valeurs des champs dans l'ordre du schéma. Un préfixe inconnu, resté dans les
// tags libres, est donc recopié tel quel.
export function composeKeywords(
  schema: FieldSchema,
  tags: readonly string[],
  fields: Record<string, readonly string[]>
): string[] {
  const keywords = [...tags]
  for (const field of schema.custom) {
    const values = fields[field.slug] ?? []
    if (field.kind === 'boolean') {
      if (values.some(isBooleanTrue)) {
        keywords.push(booleanKeyword(field.slug))
      }
      continue
    }
    for (const value of values) {
      keywords.push(keywordFor(field.slug, value))
    }
  }
  // Un slug absent du schéma peut venir d'un catalogue lu avant une suppression
  // ou un renommage : ses valeurs sont recopiées plutôt que perdues.
  const known = new Set(schema.custom.map((field) => field.slug))
  for (const [slug, values] of Object.entries(fields)) {
    if (known.has(slug)) {
      continue
    }
    for (const value of values) {
      if (value.trim()) {
        keywords.push(keywordFor(slug, value))
      }
    }
  }
  return keywords
}

// Normalise les valeurs d'un champ avant écriture : booléen ramené à `true` ou
// absent, texte découpé, dédoublonné et borné à 64 octets. Un slug inconnu ou
// une valeur invalide lève une erreur explicite, jamais une écriture partielle.
export function normalizeFieldValues(
  schema: FieldSchema,
  slug: string,
  values: readonly string[]
): string[] {
  const field = schema.custom.find((candidate) => candidate.slug === slug)
  if (!field) {
    throw new Error(`Champ inconnu : ${slug}`)
  }

  if (field.kind === 'boolean') {
    const normalized = new Set(values.map((value) => value.trim().toLowerCase()))
    if (normalized.size === 0 || (normalized.size === 1 && normalized.has('false'))) {
      return []
    }
    if (normalized.size === 1 && normalized.has('true')) {
      return ['true']
    }
    throw new Error(`Valeur booléenne invalide : ${slug}`)
  }

  const normalized: string[] = []
  const seen = new Set<string>()
  for (const raw of values) {
    const value = raw.trim()
    if (!value || seen.has(value.toLowerCase())) {
      continue
    }
    const keyword = keywordFor(slug, value)
    if (keywordBytes(keyword) > MAX_KEYWORD_BYTES) {
      throw new Error(`Le mot-clé « ${keyword} » dépasse ${MAX_KEYWORD_BYTES} octets.`)
    }
    seen.add(value.toLowerCase())
    normalized.push(value)
  }
  return normalized
}

// Champs affichés dans le panneau, dans l'ordre du schéma.
export function visibleFields(schema: FieldSchema): CustomField[] {
  return schema.custom.filter((field) => !field.hidden)
}

// Préfixes pris dans les mots-clés mais absents du schéma : candidats à la
// conversion, jamais adoptés d'office.
export function detectUnknownPrefixes(
  schema: FieldSchema,
  keywords: Iterable<string>
): string[] {
  const known = new Set(schema.custom.map((field) => field.slug))
  const prefixes = new Set<string>()
  for (const keyword of keywords) {
    const parts = splitKeyword(keyword)
    if (!parts || !parts.value) {
      continue
    }
    const prefix = slugify(parts.prefix)
    if (prefix && !known.has(prefix)) {
      prefixes.add(prefix)
    }
  }
  return [...prefixes]
}


// Un préfixe à migrer sur les fichiers, décrit indépendamment d'Electron pour
// que la préparation du schéma reste testable.
export interface FieldRename {
  from: string
  to: string
  label: string
}

export interface FieldSchemaUpdate {
  // Le schéma final, slugs recalculés depuis les libellés.
  schema: FieldSchema
  // Les champs existants dont le préfixe change et dont les tags doivent suivre.
  renames: FieldRename[]
}

// Svelte 5 expose l'état comme des proxys, qu'Electron ne sait pas cloner dans
// un IPC : tout schéma franchissant cette frontière passe par une copie simple,
// qui ne contient plus que des valeurs ordinaires.
export function cloneFieldSchema(source: FieldSchema): FieldSchema {
  return {
    version: source.version,
    custom: source.custom.map((field) => ({ ...field })),
    conventional: Object.fromEntries(
      CONVENTIONAL_KEYS.map((key) => [key, { ...source.conventional[key] }])
    ) as FieldSchema['conventional'],
    refusedTags: [...source.refusedTags],
    firstOpenDone: source.firstOpenDone
  }
}

// Prépare l'enregistrement d'un brouillon : un libellé modifié donne un nouveau
// slug (sauf pour les champs de base, verrouillés), un champ absent du schéma
// d'origine est une création. Une collision est refusée avant toute écriture.
export function planFieldSchemaUpdate(
  original: FieldSchema,
  draft: FieldSchema
): FieldSchemaUpdate {
  const custom: CustomField[] = []
  const renames: FieldRename[] = []
  const finalSlugs = new Set<string>()

  draft.custom.forEach((field, index) => {
    const label = field.label.trim()
    if (!label) {
      throw new Error('Le libellé ne peut pas être vide.')
    }
    if (label.length > MAX_LABEL_LENGTH) {
      throw new Error(`Le libellé dépasse ${MAX_LABEL_LENGTH} caractères.`)
    }
    const isBase = BASE_SLUGS.has(field.slug)
    const slug = isBase ? field.slug : slugify(label)
    if (!slug) {
      throw new Error('Le libellé doit contenir au moins une lettre ou un chiffre.')
    }
    // Recréer un champ de base supprimé sous son ancien nom ne doit pas
    // changer silencieusement son type à l'enregistrement.
    const imposed = baseFieldKind(slug)
    if (imposed && imposed !== field.kind) {
      throw new Error('Le type de ce champ est imposé.')
    }
    if (!isBase && RESERVED_SLUGS.includes(slug)) {
      throw new Error('Ce nom est réservé.')
    }
    if (finalSlugs.has(slug)) {
      throw new Error('Un champ porte déjà ce nom.')
    }
    finalSlugs.add(slug)

    custom.push({ ...field, label, slug, order: index })
    const exists = original.custom.some((candidate) => candidate.slug === field.slug)
    if (!isBase && exists && slug !== field.slug) {
      renames.push({ from: field.slug, to: slug, label })
    }
  })

  // Le brouillon reste un proxy Svelte : on renvoie une copie envoyable en IPC.
  return { schema: cloneFieldSchema({ ...draft, custom }), renames }
}

export function labelError(schema: FieldSchema, label: string, exceptSlug?: string): string | null {
  const trimmed = label.trim()
  if (!trimmed) {
    return 'Le libellé ne peut pas être vide.'
  }
  if (trimmed.length > MAX_LABEL_LENGTH) {
    return `Le libellé dépasse ${MAX_LABEL_LENGTH} caractères.`
  }
  const slug = slugify(trimmed)
  if (!slug) {
    return 'Le libellé doit contenir au moins une lettre ou un chiffre.'
  }
  if (RESERVED_SLUGS.includes(slug)) {
    return 'Ce nom est réservé.'
  }
  const clash = schema.custom.some(
    (field) => field.slug === slug && field.slug !== exceptSlug
  )
  if (clash) {
    return 'Un champ porte déjà ce nom.'
  }
  return null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeKind(value: unknown): FieldKind {
  return value === 'boolean' ? 'boolean' : 'text'
}

function normalizeHidden(value: unknown): boolean {
  return value === true
}

function normalizeLabel(value: unknown, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback
  }
  const label = value.trim()
  return label && label.length <= MAX_LABEL_LENGTH ? label : fallback
}

// Lecture tolérante : un schéma corrompu ne doit pas empêcher d'ouvrir un
// coffre. Un fichier sans tableau `custom` retombe sur les défauts ; un tableau
// vide, lui, signifie que l'utilisateur a supprimé tous ses champs.
export function normalizeFieldSchema(value: unknown): FieldSchema {
  const record = isRecord(value) ? value : {}
  const defaults = defaultFieldSchema()

  const custom: CustomField[] = []
  const seen = new Set<string>()
  const stored = Array.isArray(record.custom)
    ? record.custom
    : BASE_FIELDS.map((field) => ({ ...field }))
  for (const entry of stored) {
    if (!isRecord(entry)) {
      continue
    }
    // Le slug est la clé de lecture des tags : il est toujours normalisé,
    // sinon un `Collection` écrit à la main ne matcherait jamais les préfixes.
    const slug = slugify(typeof entry.slug === 'string' ? entry.slug : '')
    if (!slug || RESERVED_SLUGS.includes(slug) || seen.has(slug)) {
      continue
    }
    const label = normalizeLabel(entry.label, slug)
    seen.add(slug)
    custom.push({
      slug,
      label,
      kind: normalizeKind(entry.kind),
      order: Number.isInteger(entry.order) ? (entry.order as number) : custom.length,
      hidden: normalizeHidden(entry.hidden)
    })
  }

  // Un champ de base encore présent garde son type imposé ; un champ supprimé
  // ne revient pas. L'ordre est contigu et suit celui du fichier.
  const merged: CustomField[] = custom.map((field) => {
    const base = BASE_FIELDS.find((candidate) => candidate.slug === field.slug)
    return base ? { ...field, kind: base.kind } : field
  })
  const ordered = merged.map((field, index) => ({ ...field, order: index }))

  const conventional = cloneConventional(DEFAULT_CONVENTIONAL)
  const conventionalInput = isRecord(record.conventional) ? record.conventional : {}
  for (const key of CONVENTIONAL_KEYS) {
    const entry = conventionalInput[key]
    if (!isRecord(entry)) {
      continue
    }
    conventional[key] = {
      label: normalizeLabel(entry.label, DEFAULT_CONVENTIONAL[key].label),
      hidden: normalizeHidden(entry.hidden)
    }
  }

  const refusedTags = Array.isArray(record.refusedTags)
    ? record.refusedTags
        .filter((tag): tag is string => typeof tag === 'string')
        .map((tag) => tag.trim())
        .filter(Boolean)
    : []

  return {
    version: 1,
    custom: ordered,
    conventional,
    refusedTags: [...new Set(refusedTags)],
    firstOpenDone: record.firstOpenDone === true
  }
}
