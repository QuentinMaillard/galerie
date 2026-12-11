import type { ImageMetadata, MetadataChanges } from '../shared/types'
import { resolveImage } from './imageRequest'
import type { ImageRequestDeps } from './imageRequest'

export interface MetadataWriteDeps extends ImageRequestDeps {
  write: (file: string, changes: MetadataChanges) => Promise<ImageMetadata>
}

export interface MetadataWrite {
  id: string
  // Chemin résolu avant l'écriture : il reste l'unique cible, même si le
  // coffre change pendant que l'écriture est en vol.
  source: string
  changes: MetadataChanges
  // État relu après écriture : le fichier reste la source de vérité.
  metadata: ImageMetadata
}

const INVALID_CHANGES = 'Modification de métadonnées invalide'
const INVALID_FIELD = 'Valeur de champ invalide'
const WRITABLE_FIELDS = new Set([
  'title',
  'artist',
  'year',
  'tags',
  'comment',
  'fields'
])
const TEXT_FIELDS = ['title', 'artist', 'year', 'comment'] as const

// Le renderer n'envoie qu'un sous-ensemble des champs du modèle. On refuse les
// clés inconnues plutôt que de les ignorer : une faute de frappe ne doit pas
// produire une écriture silencieusement vide.
export async function writeMetadataFor(
  id: unknown,
  changes: unknown,
  deps: MetadataWriteDeps
): Promise<MetadataWrite> {
  const image = resolveImage(id, deps)

  if (typeof changes !== 'object' || changes === null || Array.isArray(changes)) {
    throw new Error(INVALID_CHANGES)
  }

  const record = changes as Record<string, unknown>
  if (Object.keys(record).some((key) => !WRITABLE_FIELDS.has(key))) {
    throw new Error(INVALID_CHANGES)
  }

  const fields: MetadataChanges = {}
  for (const field of TEXT_FIELDS) {
    if (!(field in record)) {
      continue
    }
    const value = record[field]
    if (typeof value !== 'string') {
      throw new Error(`${INVALID_FIELD} : ${field}`)
    }
    if (field === 'year' && value.trim() && !/^\d{4}$/.test(value.trim())) {
      throw new Error(`${INVALID_FIELD} : year`)
    }
    fields[field] = value
  }

  if ('fields' in record) {
    const incoming = record.fields
    if (typeof incoming !== 'object' || incoming === null || Array.isArray(incoming)) {
      throw new Error(`${INVALID_FIELD} : fields`)
    }
    const normalized: Record<string, string[]> = {}
    for (const [slug, values] of Object.entries(incoming)) {
      if (
        !slug ||
        !Array.isArray(values) ||
        values.some((value) => typeof value !== 'string')
      ) {
        throw new Error(`${INVALID_FIELD} : fields`)
      }
      normalized[slug] = values
    }
    fields.fields = normalized
  }

  if ('tags' in record) {
    const tags = record.tags
    if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string')) {
      throw new Error(`${INVALID_FIELD} : tags`)
    }
    fields.tags = tags
  }

  if (Object.keys(fields).length === 0) {
    throw new Error(INVALID_CHANGES)
  }

  const metadata = await deps.write(image.source, fields)
  return { id: image.id, source: image.source, changes: fields, metadata }
}
