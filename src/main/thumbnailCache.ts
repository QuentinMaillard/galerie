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
