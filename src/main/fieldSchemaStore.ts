import { join } from 'node:path'
import { normalizeFieldSchema } from '../shared/fields'
import type { FieldSchema } from '../shared/fields'
import { readJsonFile, writeJsonAtomic } from './jsonFile'

// Le schéma vit dans un dossier caché du coffre : le scan et le watcher
// l'ignorent déjà, il ne fait donc jamais partie de la collection.
export const SCHEMA_DIRECTORY = '.galerie'
export const SCHEMA_FILENAME = 'fields.json'

export function fieldSchemaFile(vaultPath: string): string {
  return join(vaultPath, SCHEMA_DIRECTORY, SCHEMA_FILENAME)
}

// Un cache par coffre : la lecture du schéma précède chaque lecture de
// métadonnées, et relire le JSON à chaque image serait du bruit inutile.
export class FieldSchemaStore {
  private readonly cache = new Map<string, FieldSchema>()

  // Le schéma se crée à la première ouverture d'un coffre. Une création ratée
  // ne doit pas empêcher de consulter la galerie : l'erreur est signalée et le
  // schéma en mémoire reste utilisable.
  get(vaultPath: string): FieldSchema {
    const cached = this.cache.get(vaultPath)
    if (cached) {
      return cached
    }

    const schema = this.load(vaultPath)
    this.cache.set(vaultPath, schema)
    return schema
  }

  set(vaultPath: string, schema: FieldSchema): FieldSchema {
    const normalized = normalizeFieldSchema(schema)
    writeJsonAtomic(fieldSchemaFile(vaultPath), normalized)
    this.cache.set(vaultPath, normalized)
    return normalized
  }

  // Une suppression de coffre ou un changement de dossier doit oublier le
  // schéma : le prochain accès relira le fichier.
  forget(vaultPath: string): void {
    this.cache.delete(vaultPath)
  }

  private load(vaultPath: string): FieldSchema {
    const file = fieldSchemaFile(vaultPath)
    const result = readJsonFile(file, normalizeFieldSchema)
    switch (result.status) {
      case 'ok':
        return result.value
      case 'missing':
        return this.create(vaultPath)
      case 'unreadable':
        console.warn(`Schéma des champs illisible : ${file}`, result.error)
        return normalizeFieldSchema(null)
      case 'invalid':
        if (result.error !== undefined) {
          console.warn(`Schéma des champs corrompu : ${file}`, result.error)
        } else {
          console.warn(`Schéma des champs invalide : ${file}`)
        }
        // On ne réécrit pas un fichier qu'on n'a pas compris : les valeurs
        // priment sur le confort, et l'utilisateur peut le réparer à la main.
        return normalizeFieldSchema(null)
    }
  }

  private create(vaultPath: string): FieldSchema {
    const schema = normalizeFieldSchema(null)
    try {
      writeJsonAtomic(fieldSchemaFile(vaultPath), schema)
    } catch (error) {
      console.warn(`Schéma des champs non créé : ${vaultPath}`, error)
    }
    return schema
  }
}
