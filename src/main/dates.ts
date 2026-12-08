// Date d'ajout : la création du fichier, avec le mtime en repli quand le
// système ne fournit pas de birthtime. L'index de première détection (F6)
// affinera ce calcul lors d'un déplacement.
export function addedAtFromTimes(birthtimeMs: number, mtimeMs: number): number {
  return birthtimeMs > 0 ? birthtimeMs : mtimeMs
}
