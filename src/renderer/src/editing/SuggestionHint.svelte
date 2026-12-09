<script lang="ts">
  import type { FieldSuggestion } from './suggestion'

  let { suggestion }: { suggestion: FieldSuggestion } = $props()

  let busy = $state(false)
  let failed = $state(false)

  async function accept(): Promise<void> {
    if (busy) {
      return
    }
    busy = true
    failed = false
    try {
      await suggestion.onaccept()
    } catch (error) {
      console.error('Suggestion non enregistrée', error)
      failed = true
    } finally {
      busy = false
    }
  }
</script>

<p class="suggestion">
  <span>Depuis le dossier : <strong>{suggestion.value}</strong></span>
  <span class="actions">
    <button
      type="button"
      aria-label={`Utiliser la suggestion « ${suggestion.value} » comme ${suggestion.label}`}
      disabled={busy}
      onpointerdown={(event) => event.preventDefault()}
      onclick={() => void accept()}
    >
      Utiliser
    </button>
    <button
      type="button"
      aria-label={`Ignorer la suggestion « ${suggestion.value} » comme ${suggestion.label}`}
      disabled={busy}
      onpointerdown={(event) => event.preventDefault()}
      onclick={suggestion.ondismiss}
    >
      Ignorer
    </button>
  </span>
  {#if failed}
    <span class="failed">non enregistré</span>
  {/if}
</p>

<style>
  .suggestion {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 8px;
    align-items: baseline;
    margin: 0;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.5;
  }

  strong {
    color: var(--ink);
    font-weight: 400;
  }

  .actions {
    display: inline-flex;
    gap: 8px;
  }

  button {
    padding: 0;
    color: inherit;
    font: inherit;
    background: none;
    border: 0;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
    cursor: pointer;
  }

  button:hover {
    color: var(--ink);
  }

  button:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .failed {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
  }
</style>
