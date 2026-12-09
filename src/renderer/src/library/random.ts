import type { ImageEntry } from '../../../shared/types'

// Tirage Fisher-Yates : chaque œuvre reçoit un rang unique. Le tirage n'a lieu
// qu'au moment où l'on choisit « aléatoire » ; ensuite l'ordre est stable et un
// filtre conserve l'ordre relatif des œuvres restantes.
export function drawRanks(
  images: readonly ImageEntry[],
  random: () => number = Math.random
): Map<string, number> {
  const order = images.map((_, index) => index)
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)))
    const swap = order[i]
    order[i] = order[j]
    order[j] = swap
  }
  const ranks = new Map<string, number>()
  order.forEach((imageIndex, rank) => ranks.set(images[imageIndex].id, rank))
  return ranks
}
