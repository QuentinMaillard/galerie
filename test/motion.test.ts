import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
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

const sourceRoot = fileURLToPath(
  new URL('../src/renderer/src', import.meta.url)
)

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? filesUnder(path) : [path]
  })
}

function withoutDurationTokens(style: string): string {
  return style
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/:root\s*\{[^}]*\}/g, '')
    .replace(/\/\/.*$/gm, '')
}

// Une durée littérale non nulle dans un style est une valeur en dur qui
// échappe à la grammaire. Les déclarations de jetons sont retirées plus haut.
const LITERAL_TIME = /(?:^|[^\w-])(\d*\.?\d+)(ms|s)\b/g

describe('vocabulaire temporel', () => {
  it('expose les quatre durées', () => {
    expect(DUR_TOUCH_MS).toBe(120)
    expect(DUR_UI_MS).toBe(200)
    expect(DUR_MOVE_MS).toBe(280)
    expect(DUR_SLEEP_MS).toBe(700)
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

describe('durées littérales', () => {
  it('n’en laisse aucune dans les styles des composants', () => {
    const svelteStyles = filesUnder(sourceRoot)
      .filter((file) => file.endsWith('.svelte'))
      .flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(
          (match) => [file, match[1]] as const
        )
      )

    const tsSources = filesUnder(sourceRoot)
      .filter((file) => file.endsWith('.ts'))
      .map((file) => [file, readFileSync(file, 'utf8')] as const)

    const offenders = [
      [new URL('../src/renderer/src/styles/global.css', import.meta.url).pathname, css],
      ...svelteStyles,
      ...tsSources
    ].flatMap(([file, style]) => {
      const matches = withoutDurationTokens(style).matchAll(LITERAL_TIME)
      return [...matches]
        .filter((match) => Number(match[1]) !== 0)
        .map((match) => `${file}: ${match[0].trim()}`)
    })

    expect(offenders).toEqual([])
  })
})
