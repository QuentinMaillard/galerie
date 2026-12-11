// La recherche, les filtres et l'édition du vocabulaire comparent des valeurs
// saisies à des métadonnées dont l'orthographe varie (accents, casse,
// ligatures). Une seule forme normalisée sert à toutes les comparaisons
// d'égalité et de sous-chaîne, dans le renderer comme dans le processus
// principal.

const collator = new Intl.Collator('fr', { sensitivity: 'base' })

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    // `œ` et `æ` ne se décomposent pas en NFD : on les déplie à la main.
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
}

// Ordre alphabétique français, insensible à la casse et aux accents. Les
// égalités résiduelles sont départagées par l'appelant, jamais ici.
export function compareText(a: string, b: string): number {
  return collator.compare(a, b)
}
