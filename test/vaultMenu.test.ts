import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  new URL('../src/renderer/src/VaultMenu.svelte', import.meta.url),
  'utf8'
)
const style = /<style[^>]*>([\s\S]*?)<\/style>/.exec(source)?.[1] ?? ''

describe('menu des coffres', () => {
  it('réserve la classe current à la ligne du coffre ouvert', () => {
    // Le déclencheur et la ligne active ont déjà partagé `.current` : la règle
    // du bouton (16 px) s'appliquait alors à la ligne entière et rognait les
    // actions hors du panneau.
    expect(style).toMatch(/\.vault-trigger\s*\{/)
    expect(style).toMatch(/li\.current\s*\{/)
    expect(style).not.toMatch(/^\.current[\s:{]/m)
  })
})
