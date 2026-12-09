export type ViewerIntent =
  | 'close-panel'
  | 'close'
  | 'previous'
  | 'next'
  | 'toggle-info'
  | 'toggle-favorite'
  | 'toggle-slideshow'

export interface ViewerShortcutModifiers {
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

// Traduction des touches en intention, isolée du DOM pour être testable.
// Échap ferme d'abord le panneau : un seul appui ne doit jamais tout emporter.
export function viewerIntent(
  key: string,
  panelOpen: boolean,
  modifiers: ViewerShortcutModifiers = {}
): ViewerIntent | null {
  switch (key) {
    case 'Escape':
      return panelOpen ? 'close-panel' : 'close'
    case 'ArrowLeft':
      return 'previous'
    case 'ArrowRight':
      return 'next'
    case 'e':
    case 'E':
      return (modifiers.metaKey || modifiers.ctrlKey) &&
        modifiers.shiftKey &&
        !modifiers.altKey
        ? 'toggle-info'
        : null
    case 'f':
    case 'F':
      return 'toggle-favorite'
    case ' ':
    case 'Spacebar':
      return 'toggle-slideshow'
    default:
      return null
  }
}
