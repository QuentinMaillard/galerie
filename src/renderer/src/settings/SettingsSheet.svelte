<script lang="ts">
  import { tick } from 'svelte'
  import {
    IMAGE_WIDTH_MAX,
    IMAGE_WIDTH_MIN,
    IMAGE_WIDTH_STEP,
    SLIDE_SECONDS_CHOICES
  } from '../../../shared/settings'
  import type { VaultSettings } from '../../../shared/settings'

  import ShortcutList from '../ShortcutList.svelte'

  type CacheState = 'idle' | 'working' | 'done' | 'failed'

  let {
    open,
    settings,
    error = null,
    cacheState,
    inert = false,
    onclose,
    onslideshow,
    onwidthinput,
    onwidthcommit,
    onrebuild
  }: {
    open: boolean
    settings: VaultSettings
    error?: string | null
    cacheState: CacheState
    inert?: boolean
    onclose: () => void
    onslideshow: (seconds: number) => void
    onwidthinput: (width: number) => void
    onwidthcommit: (width: number) => void
    onrebuild: () => void
  } = $props()

  let sheet: HTMLElement | undefined = $state()
  let previousFocus: HTMLElement | null = null

  function formatSeconds(seconds: number): string {
    return `${String(seconds).replace('.', ',')} s`
  }

  // Même tenue que la feuille des raccourcis : montée en permanence pour
  // pouvoir s'effacer, focus pris à l'ouverture et rendu à la fermeture.
  $effect(() => {
    if (!open) {
      return
    }

    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    void tick().then(() => {
      if (open) {
        sheet?.focus()
      }
    })

    return () => {
      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  })
</script>

<dialog
  class="backdrop"
  class:closed={!open}
  open
  inert={inert || !open}
  aria-modal="true"
  aria-labelledby="settings-title"
  onpointerdown={(event) => {
    if (open && event.target === event.currentTarget) {
      onclose()
    }
  }}
>
  <div bind:this={sheet} class="sheet" tabindex="-1">
    <header class="head">
      <h2 id="settings-title">Réglages</h2>
      <div class="dismiss">
        <span class="escape"><kbd>Échap</kbd> ferme</span>
        <button type="button" aria-label="Fermer les réglages" onclick={onclose}>×</button>
      </div>
    </header>

    <section class="group">
      <h3>Diaporama</h3>
      <p class="hint">Durée d’affichage de chaque œuvre.</p>
      <div class="choices" role="radiogroup" aria-label="Durée d’affichage de chaque œuvre">
        {#each SLIDE_SECONDS_CHOICES as seconds}
          <label class="choice">
            <input
              type="radio"
              name="slide-seconds"
              value={seconds}
              checked={settings.slideshowSeconds === seconds}
              onchange={() => onslideshow(seconds)}
            />
            <span>{formatSeconds(seconds)}</span>
          </label>
        {/each}
      </div>
    </section>

    <section class="group">
      <h3>Taille des images</h3>
      <div class="slider-row">
        <input
          type="range"
          min={IMAGE_WIDTH_MIN}
          max={IMAGE_WIDTH_MAX}
          step={IMAGE_WIDTH_STEP}
          value={settings.imageWidth}
          aria-label="Taille des images"
          aria-valuetext={`${settings.imageWidth} pixels`}
          oninput={(event) => onwidthinput(Number(event.currentTarget.value))}
          onchange={(event) => onwidthcommit(Number(event.currentTarget.value))}
        />
        <span class="slider-value">{settings.imageWidth} px</span>
      </div>
      <p class="hint">La grille et la timeline suivent aussitôt.</p>
    </section>

    <section class="group">
      <h3>Vignettes</h3>
      <p class="hint">
        Si une image s’affiche mal, reconstruisez les vignettes. Les fichiers d’origine ne sont
        jamais modifiés.
      </p>
      <div class="action-row">
        <button
          type="button"
          class="action"
          disabled={cacheState === 'working'}
          onclick={onrebuild}
        >
          {cacheState === 'working' ? 'Reconstruction…' : 'Reconstruire les vignettes'}
        </button>
        {#if cacheState === 'done'}
          <span class="status" role="status">Cache reconstruit.</span>
        {/if}
        {#if cacheState === 'failed'}
          <span class="status failed" role="alert">Reconstruction impossible.</span>
        {/if}
      </div>
    </section>

    <section class="group">
      <h3>Raccourcis clavier</h3>
      <ShortcutList />
    </section>

    {#if error}
      <p class="error" role="alert">{error}</p>
    {/if}
  </div>
</dialog>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 19;
    display: grid;
    width: 100%;
    max-width: none;
    height: 100%;
    max-height: none;
    margin: 0;
    padding: 24px;
    place-items: center;
    background: rgb(250 248 243 / 95%);
    border: 0;
    opacity: 1;
    visibility: visible;
    transition:
      opacity var(--dur-ui) var(--ease-settle),
      visibility 0s linear 0s;
  }

  .backdrop.closed {
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transition:
      opacity var(--dur-ui) var(--ease-settle),
      visibility 0s linear var(--dur-ui);
  }

  .sheet {
    width: min(520px, 100%);
    max-height: calc(100vh - 48px);
    overflow: auto;
    outline: none;
  }

  .head {
    position: relative;
    margin-bottom: 24px;
  }

  h2 {
    margin: 0;
    font-family: var(--display);
    font-size: 26px;
    font-weight: 500;
    line-height: 1.15;
    letter-spacing: 0.01em;
    text-align: center;
  }

  .dismiss {
    position: absolute;
    top: 0;
    right: 0;
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .escape {
    color: var(--muted);
    font-size: 11px;
  }

  .escape kbd {
    padding: 1px 4px;
    color: var(--ink);
    font-family: inherit;
    font-size: 10px;
    background: #f3efe6;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
  }

  .dismiss button {
    padding: 0 2px;
    color: var(--muted);
    font-family: inherit;
    font-size: 20px;
    line-height: 1;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .dismiss button:hover {
    color: var(--ink);
  }

  .dismiss button:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .group + .group {
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid rgb(58 54 48 / 10%);
  }

  h3 {
    margin: 0 0 8px;
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .hint {
    margin: 0 0 10px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.5;
  }

  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .choice {
    display: inline-flex;
  }

  .choice input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .choice span {
    display: inline-block;
    min-width: 52px;
    padding: 4px 10px;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
    background: none;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
    cursor: pointer;
    transition:
      color var(--dur-touch) var(--ease-settle),
      border-color var(--dur-touch) var(--ease-settle);
  }

  .choice input:checked + span {
    color: var(--ink);
    border-color: rgb(58 54 48 / 45%);
  }

  .choice input:focus-visible + span {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .slider-row {
    display: flex;
    gap: 14px;
    align-items: center;
  }

  .slider-row input[type='range'] {
    flex: 1;
    min-width: 0;
    accent-color: var(--ink);
  }

  .slider-value {
    min-width: 52px;
    color: var(--muted);
    font-size: 12px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .action-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: baseline;
  }

  .action {
    padding: 4px 12px;
    color: var(--ink);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 1px solid rgb(58 54 48 / 22%);
    border-radius: 3px;
    cursor: pointer;
    transition: border-color var(--dur-touch) var(--ease-settle);
  }

  .action:hover:not(:disabled) {
    border-color: rgb(58 54 48 / 50%);
  }

  .action:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .action:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .status {
    color: var(--muted);
    font-size: 12px;
  }

  .status.failed {
    color: var(--ink);
  }

  .error {
    margin: 12px 0 0;
    color: var(--ink);
    font-size: 12px;
    text-align: center;
  }
</style>
