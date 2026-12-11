import type { ImageMetadata, MetadataChanges } from '../shared/types'
import type { FieldSchema } from '../shared/fields'

export interface FieldMigrationDeps {
  // Chemins absolus des fichiers du coffre, dans un ordre stable.
  files: readonly string[]
  // Schéma qui connaît encore l'ancien préfixe : il sert à le lire.
  fromSchema: FieldSchema
  // Schéma intermédiaire qui connaît les deux préfixes : il sert à écrire,
  // sinon la nouvelle valeur serait refusée comme champ inconnu.
  writeSchema: FieldSchema
  fromSlug: string
  toSlug: string
  read: (file: string, schema: FieldSchema) => Promise<ImageMetadata>
  write: (
    file: string,
    changes: MetadataChanges,
    schema: FieldSchema
  ) => Promise<ImageMetadata>
}

// Recopie les valeurs d'un préfixe vers un autre, fichier par fichier. Un
// fichier sans valeur n'est jamais réécrit ; relancer l'opération après une
// interruption ne réécrit pas les fichiers déjà migrés.
export async function migrateFieldValues(deps: FieldMigrationDeps): Promise<number> {
  let migrated = 0
  for (const file of deps.files) {
    const metadata = await deps.read(file, deps.fromSchema)
    const values = metadata.fields[deps.fromSlug] ?? []
    if (values.length === 0) {
      continue
    }
    await deps.write(
      file,
      { fields: { [deps.toSlug]: [...values], [deps.fromSlug]: [] } },
      deps.writeSchema
    )
    migrated += 1
  }
  return migrated
}
