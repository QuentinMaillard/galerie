import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Prépare le dossier de cache pour une spécification de vignette donnée.
// Une spécification différente (taille, qualité, encodage) rend les vignettes
// existantes obsolètes : on les jette plutôt que de servir du flou.
export function prepareCacheDir(dir: string, spec: string): void {
  mkdirSync(dir, { recursive: true })

  const marker = join(dir, '.spec')
  const current = existsSync(marker) ? readFileSync(marker, 'utf8').trim() : null
  if (current === spec) {
    return
  }

  for (const entry of readdirSync(dir)) {
    if (entry !== '.spec') {
      rmSync(join(dir, entry), { recursive: true, force: true })
    }
  }
  writeFileSync(marker, spec)
}

// Vide un dossier de cache et le recrée vide. Utilisé pour reconstruire les
// vignettes sans toucher aux fichiers source.
export function clearCacheDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
}

// Clé du fichier de vignette : le cache doit suivre le fichier source (chemin,
// taille, mtime), pas l'identité de l'œuvre. Deux racines différentes ne
// partagent donc jamais une vignette, et un remplacement externe invalide
// l'ancienne.
export function thumbnailCacheKey(source: string, size: number, mtimeMs: number): string {
  return createHash('sha256')
    .update(`${source}\u0000${size}\u0000${mtimeMs}`)
    .digest('hex')
}
