import { describe, expect, it } from 'vitest'
import {
  SWIPE_THRESHOLD_PX,
  clearSwipeAccumulation,
  interpretSwipe,
  normalizeWheelDelta,
  resetSwipeState,
  wheelAxis
} from '../src/renderer/src/viewer/swipe'

describe('wheelAxis', () => {
  it('reconnaît un geste horizontal franc', () => {
    expect(wheelAxis(60, 10)).toBe('horizontal')
    expect(wheelAxis(-60, 10)).toBe('horizontal')
    expect(wheelAxis(150, 100)).toBe('horizontal')
  })

  it('laisse le zoom à une molette verticale', () => {
    expect(wheelAxis(0, 40)).toBe('vertical')
    expect(wheelAxis(10, 60)).toBe('vertical')
  })

  it('ignore un geste ambigu plutôt que de deviner', () => {
    expect(wheelAxis(10, 10)).toBe('ambiguous')
    expect(wheelAxis(140, 100)).toBe('ambiguous')
  })

  it('ne classe pas un mouvement nul', () => {
    expect(wheelAxis(0, 0)).toBe('none')
  })
})

describe('normalizeWheelDelta', () => {
  it('garde les pixels tels quels', () => {
    expect(normalizeWheelDelta(12, 0)).toBe(12)
  })

  it('convertit les lignes et les pages en pixels', () => {
    expect(normalizeWheelDelta(3, 1)).toBe(48)
    expect(normalizeWheelDelta(1, 2)).toBe(800)
  })
})

describe('interpretSwipe', () => {
  it('accumule avant le seuil puis rend une direction unique', () => {
    const first = interpretSwipe(resetSwipeState(), 30, 0, false)
    expect(first.direction).toBeNull()
    expect(first.state.accumulatedX).toBe(30)

    const second = interpretSwipe(first.state, SWIPE_THRESHOLD_PX - 30, 10, false)
    expect(second.direction).toBe('next')
    expect(second.state.accumulatedX).toBe(0)
  })

  it('suit le signe du geste', () => {
    expect(interpretSwipe(resetSwipeState(), 80, 0, false).direction).toBe('next')
    expect(interpretSwipe(resetSwipeState(), -80, 0, false).direction).toBe(
      'previous'
    )
  })

  it('avale l’élan et ne franchit qu’une œuvre', () => {
    const trigger = interpretSwipe(resetSwipeState(), 80, 0, false)
    expect(trigger.direction).toBe('next')

    let state = trigger.state
    for (const now of [100, 200, 300]) {
      const momentum = interpretSwipe(state, 60, now, false)
      expect(momentum.direction).toBeNull()
      state = momentum.state
    }

    const later = interpretSwipe(state, 60, 600, false)
    expect(later.direction).toBe('next')
  })

  it('laisse un nouveau balayage franc enchaîner pendant l’élan', () => {
    const trigger = interpretSwipe(resetSwipeState(), 80, 0, false)
    const momentum = interpretSwipe(trigger.state, 40, 100, false)
    expect(momentum.direction).toBeNull()

    const next = interpretSwipe(momentum.state, 80, 180, false)
    expect(next.direction).toBe('next')
  })

  it('ignore une accélération avant la fin de la garde', () => {
    const trigger = interpretSwipe(resetSwipeState(), 80, 0, false)
    const early = interpretSwipe(trigger.state, 120, 20, false)
    expect(early.direction).toBeNull()

    const stillEarly = interpretSwipe(early.state, 160, 60, false)
    expect(stillEarly.direction).toBeNull()
  })

  it('ne double pas après un spike sous le seuil', () => {
    const trigger = interpretSwipe(resetSwipeState(), 80, 0, false)
    expect(trigger.direction).toBe('next')

    const momentum = interpretSwipe(trigger.state, 20, 100, false)
    expect(momentum.direction).toBeNull()

    const weakSpike = interpretSwipe(momentum.state, 40, 160, false)
    expect(weakSpike.direction).toBeNull()

    const afterSpike = interpretSwipe(weakSpike.state, 40, 176, false)
    expect(afterSpike.direction).toBeNull()
  })

  it('ne confond pas une décroissance d’élan avec un nouveau geste', () => {
    let state = interpretSwipe(resetSwipeState(), 80, 0, false).state

    for (const [deltaX, now] of [
      [60, 100],
      [40, 200],
      [20, 300]
    ] as const) {
      const momentum = interpretSwipe(state, deltaX, now, false)
      expect(momentum.direction).toBeNull()
      state = momentum.state
    }
  })

  it('avale l’élan tant que les événements s’enchaînent', () => {
    let state = interpretSwipe(resetSwipeState(), 80, 0, false).state

    for (const now of [100, 200, 300, 400]) {
      const momentum = interpretSwipe(state, 80, now, false)
      expect(momentum.direction).toBeNull()
      state = momentum.state
    }

    const later = interpretSwipe(state, 80, 560, false)
    expect(later.direction).toBe('next')
  })

  it('autorise un nouveau balayage après 150 ms de silence', () => {
    const trigger = interpretSwipe(resetSwipeState(), 80, 0, false)
    const next = interpretSwipe(trigger.state, 80, 200, false)

    expect(next.direction).toBe('next')
  })

  it('ne navigue pas et remet à zéro quand l’image est zoomée', () => {
    const accumulated = interpretSwipe(resetSwipeState(), 40, 0, false).state
    const zoomed = interpretSwipe(accumulated, 80, 10, true)

    expect(zoomed.direction).toBeNull()
    expect(zoomed.state.accumulatedX).toBe(0)
  })

  it('oublie une accumulation interrompue par une pause', () => {
    const first = interpretSwipe(resetSwipeState(), 30, 0, false)
    const resumed = interpretSwipe(first.state, 30, 200, false)

    expect(resumed.direction).toBeNull()
    expect(resumed.state.accumulatedX).toBe(30)
  })

  it('garde la garde quand un autre axe vide l’accumulation', () => {
    const trigger = interpretSwipe(resetSwipeState(), 80, 0, false)
    const cleared = clearSwipeAccumulation(trigger.state)
    const momentum = interpretSwipe(cleared, 80, 100, false)

    expect(momentum.direction).toBeNull()
    expect(momentum.state.lockedUntil).toBe(trigger.state.lockedUntil)
  })
})
