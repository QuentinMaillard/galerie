<script lang="ts">
  import { tick } from 'svelte'
  import ShortcutList from './ShortcutList.svelte'
  import { shortcutModifier } from './shortcuts'

  let { open, onclose }: { open: boolean; onclose: () => void } = $props()

  let sheet: HTMLElement | undefined = $state()
  let previousFocus: HTMLElement | null = null

  // La feuille reste montée pour pouvoir s'effacer. À l'ouverture, le focus
  // entre dans la feuille ; à la fermeture, il revient d'où il venait.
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
  inert={!open}
  aria-modal="true"
  aria-labelledby="shortcuts-title"
  onpointerdown={(event) => {
    if (open && event.target === event.currentTarget) {
      onclose()
    }
  }}
>
  <div bind:this={sheet} class="sheet" tabindex="-1">
    <h2 id="shortcuts-title">Raccourcis</h2>

    <ShortcutList />

    <p class="footer"><kbd>{shortcutModifier}</kbd><kbd>H</kbd> referme cette feuille.</p>
  </div>
</dialog>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 20;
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

  h2 {
    margin: 0 0 24px;
    font-family: var(--display);
    font-size: 26px;
    font-weight: 500;
    line-height: 1.15;
    letter-spacing: 0.01em;
    text-align: center;
  }

  .footer {
    margin: 24px 0 0;
    padding-top: 14px;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
    border-top: 1px solid rgb(58 54 48 / 10%);
  }

  .footer kbd {
    margin: 0 2px;
    padding: 1px 4px;
    color: var(--ink);
    font-family: inherit;
    font-size: 11px;
    line-height: 1.3;
    background: #f3efe6;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
  }
</style>
