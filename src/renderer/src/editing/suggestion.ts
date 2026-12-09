// Une proposition affichée dans un champ, avec les deux gestes qui la
// referment : accepter l'écrit, ignorer la cache pour la session.
export interface FieldSuggestion {
  label: string
  value: string
  onaccept: () => Promise<void>
  ondismiss: () => void
}
