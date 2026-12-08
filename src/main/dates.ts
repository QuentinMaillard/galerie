// Date d'ajout : la création du fichier, avec le mtime en repli quand le
// système ne fournit pas de birthtime. Une date système postérieure à la
// première détection (horloge décalée, copie) ne doit pas faire croire que
// l'œuvre vient d'arriver : la première détection gagne alors.
export function addedAtFromTimes(
  birthtimeMs: number,
  mtimeMs: number,
  firstSeenMs: number
): number {
  const reference = birthtimeMs > 0 ? birthtimeMs : mtimeMs
  return Math.min(reference, firstSeenMs)
}
