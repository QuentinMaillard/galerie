import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  BEAT_MS,
  DUR_MOVE_MS,
  DUR_SLEEP_MS,
  DUR_TOUCH_MS,
  DUR_UI_MS,
  EASE_LEAVE,
  EASE_SETTLE,
  motionDuration
} from '../src/renderer/src/motion'

const css = readFileSync(
  new URL('../src/renderer/src/styles/global.css', import.meta.url),
  'utf8'
)

function token(name: string): string | undefined {
  return new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1].trim()
}

describe('vocabulaire temporel', () => {
  it('expose les quatre durées et le battement', () => {
    expect(DUR_TOUCH_MS).toBe(120)
    expect(DUR_UI_MS).toBe(200)
    expect(DUR_MOVE_MS).toBe(280)
    expect(DUR_SLEEP_MS).toBe(700)
    expect(BEAT_MS).toBe(560)
  })

  it('expose les deux courbes', () => {
    expect(EASE_SETTLE).toBe('cubic-bezier(0.22, 0.61, 0.36, 1)')
    expect(EASE_LEAVE).toBe('cubic-bezier(0.55, 0.06, 0.68, 0.19)')
  })

  it('annule les durées quand le mouvement est réduit', () => {
    expect(motionDuration(DUR_TOUCH_MS, true)).toBe(0)
    expect(motionDuration(DUR_UI_MS, true)).toBe(0)
    expect(motionDuration(DUR_MOVE_MS, true)).toBe(0)
    expect(motionDuration(DUR_SLEEP_MS, true)).toBe(0)
    expect(motionDuration(DUR_MOVE_MS, false)).toBe(280)
  })
})

describe('parité CSS / TypeScript', () => {
  it('déclare les mêmes durées et les mêmes courbes', () => {
    expect(token('dur-touch')).toBe(`${DUR_TOUCH_MS}ms`)
    expect(token('dur-ui')).toBe(`${DUR_UI_MS}ms`)
    expect(token('dur-move')).toBe(`${DUR_MOVE_MS}ms`)
    expect(token('dur-sleep')).toBe(`${DUR_SLEEP_MS}ms`)
    expect(token('ease-settle')).toBe(EASE_SETTLE)
    expect(token('ease-leave')).toBe(EASE_LEAVE)
  })

  it('remet les quatre durées à zéro sous prefers-reduced-motion', () => {
    const media = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(media).toContain('@media (prefers-reduced-motion: reduce)')
    for (const name of ['dur-touch', 'dur-ui', 'dur-move', 'dur-sleep']) {
      expect(new RegExp(`--${name}:\\s*0ms;`).test(media)).toBe(true)
    }
  })
})
