// Liste des gestes réellement actifs : une seule source pour la feuille des
// raccourcis et l'écran de réglages. Elle ne doit rien promettre qui ne
// fonctionne pas.

export interface Shortcut {
  keys: string[]
  action: string
}

export interface ShortcutGroup {
  title: string
  shortcuts: Shortcut[]
}

const isMac = !/Windows/.test(navigator.userAgent)

export const shortcutModifier = isMac ? '⌘' : 'Ctrl'
export const shortcutShift = isMac ? '⇧' : 'Maj'

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Grille',
    shortcuts: [
      { keys: [shortcutModifier, 'clic'], action: 'Ajouter ou retirer une œuvre de la sélection' },
      { keys: ['Entrée'], action: 'Ouvrir l’œuvre qui a le focus' },
      { keys: ['Échap'], action: 'Vider la sélection' }
    ]
  },
  {
    title: 'Plein écran',
    shortcuts: [
      { keys: ['←', '→'], action: 'Œuvre précédente ou suivante' },
      { keys: [shortcutModifier, shortcutShift, 'E'], action: 'Afficher ou masquer les informations' },
      { keys: ['F'], action: 'Ajouter ou retirer le coup de cœur' },
      { keys: ['Espace'], action: 'Lancer le diaporama' },
      { keys: ['Échap'], action: 'Fermer le panneau, puis la visionneuse' }
    ]
  },
  {
    title: 'Diaporama',
    shortcuts: [
      { keys: ['←', '→'], action: 'Changer d’œuvre' },
      { keys: ['Espace'], action: 'Arrêter le diaporama' },
      { keys: ['Échap'], action: 'Arrêter le diaporama' }
    ]
  }
]
