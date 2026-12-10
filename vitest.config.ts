import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// Les modules à runes (.svelte.ts) se compilent comme le renderer : sans le
// greffon Svelte, les tests ne peuvent pas importer la logique des champs.
export default defineConfig({
  plugins: [svelte()]
})
