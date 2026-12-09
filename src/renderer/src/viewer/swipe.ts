// Interprétation du balayage horizontal à deux doigts.
// Le trackpad émet des `wheel` : ce module sépare le geste horizontal du zoom
// vertical, accumule le déplacement, puis rend une direction unique.

export const SWIPE_RATIO = 1.5
export const SWIPE_THRESHOLD_PX = 50
export const SWIPE_SILENCE_MS = 150

// Un élan de trackpad décroît ; une nouvelle gestuelle, elle, accélère. Une
// hausse franche de l'amplitude au milieu de l'élan rouvre donc la navigation.
const SWIPE_SPIKE_FACTOR = 1.35
const SWIPE_SPIKE_MIN_PX = 10

// Les `deltaMode` ligne et page n'ont pas de taille universelle. Ces valeurs
// ramènent le geste au pixel pour que le seuil reste stable.
const LINE_HEIGHT_PX = 16
const PAGE_SIZE_PX = 800

export type WheelAxis = 'horizontal' | 'vertical' | 'ambiguous' | 'none'
export type SwipeDirection = 'previous' | 'next'

export interface SwipeState {
  readonly accumulatedX: number
  readonly lastEventAt: number | null
  readonly lockedUntil: number
  // Amplitude du dernier événement horizontal, pour reconnaître une nouvelle
  // accélération franche au milieu d'un élan qui, lui, décroît.
  readonly lastAbsX: number
}

export interface SwipeResult {
  readonly state: SwipeState
  readonly direction: SwipeDirection | null
}

export function resetSwipeState(): SwipeState {
  return { accumulatedX: 0, lastEventAt: null, lockedUntil: 0, lastAbsX: 0 }
}

// Change d'axe sans effacer la garde : une molette verticale entre deux
// balayages ne doit pas rouvrir la navigation avant la fin du silence.
export function clearSwipeAccumulation(state: SwipeState): SwipeState {
  return {
    accumulatedX: 0,
    lastEventAt: state.lastEventAt,
    lockedUntil: state.lockedUntil,
    lastAbsX: state.lastAbsX
  }
}

export function normalizeWheelDelta(delta: number, deltaMode: number): number {
  if (deltaMode === 1) {
    return delta * LINE_HEIGHT_PX
  }
  if (deltaMode === 2) {
    return delta * PAGE_SIZE_PX
  }
  return delta
}

// Horizontal : le geste domine franchement. Vertical : la molette garde le
// zoom. Entre les deux, on ne devine pas : le geste est ambigu et ignoré.
export function wheelAxis(deltaX: number, deltaY: number): WheelAxis {
  const horizontal = Math.abs(deltaX)
  const vertical = Math.abs(deltaY)
  if (horizontal === 0 && vertical === 0) {
    return 'none'
  }
  if (horizontal >= SWIPE_RATIO * vertical) {
    return 'horizontal'
  }
  if (vertical > horizontal) {
    return 'vertical'
  }
  return 'ambiguous'
}

// Un deltaX positif correspond à un balayage vers la gauche en défilement
// naturel : le contenu suit les doigts et amène l'œuvre suivante. Le réglage
// macOS inverse le signe, donc le sens du geste, sans compensation ici.
export function interpretSwipe(
  state: SwipeState,
  deltaX: number,
  now: number,
  zoomed: boolean
): SwipeResult {
  if (zoomed) {
    return { state: resetSwipeState(), direction: null }
  }

  const absX = Math.abs(deltaX)
  const absorbing =
    state.lockedUntil > 0 &&
    (now < state.lockedUntil ||
      (state.lastEventAt !== null && now - state.lastEventAt < SWIPE_SILENCE_MS))
  // L'élan décroît ; une nouvelle gestuelle commence par une accélération.
  // La garde courte reste sacrée : elle avale l'accélération du geste qui vient
  // de déclencher, sinon un seul balayage saute plusieurs œuvres.
  const spike =
    absorbing &&
    now >= state.lockedUntil &&
    state.lastAbsX > 0 &&
    absX >= SWIPE_SPIKE_MIN_PX &&
    absX > state.lastAbsX * SWIPE_SPIKE_FACTOR

  // Élan résiduel : on l'avale sans le laisser franchir une seconde œuvre.
  if (absorbing && !spike) {
    return {
      state: {
        accumulatedX: 0,
        lastEventAt: now,
        lockedUntil: state.lockedUntil,
        lastAbsX: absX
      },
      direction: null
    }
  }

  // Une pause au milieu d'un geste interrompt l'accumulation : le seuil doit
  // se franchir d'un seul élan, pas par addition de mouvements isolés.
  const silent =
    state.lastEventAt !== null && now - state.lastEventAt > SWIPE_SILENCE_MS
  const accumulatedX = (silent ? 0 : state.accumulatedX) + deltaX
  if (Math.abs(accumulatedX) < SWIPE_THRESHOLD_PX) {
    return {
      state: { accumulatedX, lastEventAt: now, lockedUntil: spike ? state.lockedUntil : 0, lastAbsX: absX },
      direction: null
    }
  }

  return {
    state: {
      accumulatedX: 0,
      lastEventAt: now,
      lockedUntil: now + SWIPE_SILENCE_MS,
      lastAbsX: absX
    },
    direction: accumulatedX > 0 ? 'next' : 'previous'
  }
}
