// Base de départ, volontairement courte : elle sert de vocabulaire commun,
// puis s'enrichit des valeurs déjà présentes dans les fichiers et des ajouts
// libres de l'utilisateur. Le fichier reste la source de vérité.
export const TYPE_OPTIONS = [
  'Peinture à l’huile',
  'Acrylique',
  'Aquarelle',
  'Gouache',
  'Tempera',
  'Fresque',
  'Pastel',
  'Fusain',
  'Graphite',
  'Encre',
  'Gravure',
  'Eau-forte',
  'Lithographie',
  'Xylographie',
  'Sérigraphie',
  'Estampe',
  'Peinture murale',
  'Peinture numérique',
  'Collage',
  'Techniques mixtes'
] as const

export const MOVEMENT_OPTIONS = [
  'Préhistoire',
  'Égypte antique',
  'Grèce antique',
  'Rome antique',
  'Art byzantin',
  'Art roman',
  'Art gothique',
  'Renaissance',
  'Maniérisme',
  'Baroque',
  'Rococo',
  'Néoclassicisme',
  'Romantisme',
  'Réalisme',
  'Impressionnisme',
  'Post-impressionnisme',
  'Symbolisme',
  'Art nouveau',
  'Fauvisme',
  'Cubisme',
  'Futurisme',
  'Expressionnisme',
  'Dadaïsme',
  'Surréalisme',
  'Abstraction',
  'Expressionnisme abstrait',
  'Pop art',
  'Minimalisme',
  'Art contemporain',
  'Ukiyo-e',
  'Art islamique',
  'Art africain',
  'Art précolombien',
  'Art océanien',
  'Street art'
] as const

// La base passe en premier, puis les valeurs rencontrées dans les fichiers :
// une casse différente ne crée pas de doublon.
export function mergeOptions(
  base: readonly string[],
  extra: readonly string[]
): string[] {
  const seen = new Set<string>()
  const options: string[] = []

  for (const raw of [...base, ...extra]) {
    const value = raw.trim()
    const key = value.toLowerCase()
    if (!value || seen.has(key)) {
      continue
    }
    seen.add(key)
    options.push(value)
  }

  return options
}
