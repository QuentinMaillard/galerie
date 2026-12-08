export type ViewerAction = 'close' | 'previous' | 'next'

// Traduction des touches en intention, isolée du DOM pour être testable.
export function actionForKey(key: string): ViewerAction | null {
  switch (key) {
    case 'Escape':
      return 'close'
    case 'ArrowLeft':
      return 'previous'
    case 'ArrowRight':
      return 'next'
    default:
      return null
  }
}
