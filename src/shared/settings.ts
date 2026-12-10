// Réglages du coffre : des préférences d'affichage, jamais une source de
// vérité. Un fichier absent, corrompu ou incomplet retombe toujours sur les
// valeurs par défaut.

export const SLIDE_SECONDS_CHOICES = [3.5, 5, 10, 20, 30] as const
export const DEFAULT_SLIDE_SECONDS = 3.5

// Largeur d'une colonne de la grille, en pixels CSS. La timeline suit à la
// moitié. Le maximum est la largeur native d'une vignette (960 px) : au-delà,
// on agrandirait une image déjà interpolée. En pratique, il permet d'arriver à
// une seule œuvre par ligne.
export const IMAGE_WIDTH_MIN = 180
export const IMAGE_WIDTH_MAX = 960
export const IMAGE_WIDTH_STEP = 10
export const DEFAULT_IMAGE_WIDTH = 300

export interface VaultSettings {
  slideshowSeconds: number
  imageWidth: number
}

export type VaultSettingsPatch = Partial<VaultSettings>

export const DEFAULT_VAULT_SETTINGS: VaultSettings = {
  slideshowSeconds: DEFAULT_SLIDE_SECONDS,
  imageWidth: DEFAULT_IMAGE_WIDTH
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function normalizeSlideSeconds(value: unknown): number {
  const choice = SLIDE_SECONDS_CHOICES.find((seconds) => seconds === value)
  return choice ?? DEFAULT_SLIDE_SECONDS
}

export function normalizeImageWidth(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_IMAGE_WIDTH
  }
  const stepped = Math.round(value / IMAGE_WIDTH_STEP) * IMAGE_WIDTH_STEP
  return Math.min(IMAGE_WIDTH_MAX, Math.max(IMAGE_WIDTH_MIN, stepped))
}

export function normalizeVaultSettings(value: unknown): VaultSettings {
  const record = isRecord(value) ? value : {}
  return {
    slideshowSeconds: normalizeSlideSeconds(record.slideshowSeconds),
    imageWidth: normalizeImageWidth(record.imageWidth)
  }
}

// Un patch ne touche que les champs qu'il nomme ; tout le reste est conservé.
export function mergeVaultSettings(current: VaultSettings, patch: unknown): VaultSettings {
  const record = isRecord(patch) ? patch : {}
  return normalizeVaultSettings({
    slideshowSeconds: 'slideshowSeconds' in record ? record.slideshowSeconds : current.slideshowSeconds,
    imageWidth: 'imageWidth' in record ? record.imageWidth : current.imageWidth
  })
}
