// « Vu en vrai » n'a pas de booléen standard distinct du favori : il vit comme
// un mot-clé réservé, comparé sans tenir compte de la casse.
export const SEEN_TAG = 'Vu en vrai'

export function isSeen(tags: readonly string[]): boolean {
  return tags.some((tag) => tag.toLowerCase() === SEEN_TAG.toLowerCase())
}

export function withSeen(tags: readonly string[], seen: boolean): string[] {
  const others = tags.filter((tag) => tag.toLowerCase() !== SEEN_TAG.toLowerCase())
  return seen ? [...others, SEEN_TAG] : others
}
