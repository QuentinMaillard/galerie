// Une suppression externe est différée : un déplacement se manifeste souvent
// par un `unlink` suivi d'un `add` au nouveau chemin. La grâce laisse le nouvel
// événement annuler la suppression avant qu'elle ne touche l'index.
export interface RemovalGrace {
  schedule(path: string, remove: () => void): void
  cancel(path: string): void
  clear(): void
}

export function createRemovalGrace(delayMs: number): RemovalGrace {
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  function cancel(path: string): void {
    const timer = timers.get(path)
    if (timer) {
      clearTimeout(timer)
      timers.delete(path)
    }
  }

  return {
    schedule(path, remove) {
      cancel(path)
      timers.set(
        path,
        setTimeout(() => {
          timers.delete(path)
          remove()
        }, delayMs)
      )
    },
    cancel,
    clear() {
      for (const timer of timers.values()) {
        clearTimeout(timer)
      }
      timers.clear()
    }
  }
}
