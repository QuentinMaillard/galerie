// Contrat clavier des champs de la barre de sélection. Un premier Échap vide
// le champ ; une fois vide, Échap quitte la sélection. Entrée applique.
export type BulkKeyAction = 'apply' | 'clear-field' | 'clear-selection' | 'pass'

export function bulkKeyAction(key: string, hasValue: boolean): BulkKeyAction {
  if (key === 'Enter') {
    return 'apply'
  }
  if (key === 'Escape') {
    return hasValue ? 'clear-field' : 'clear-selection'
  }
  return 'pass'
}
