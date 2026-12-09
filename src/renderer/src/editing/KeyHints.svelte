<script lang="ts">
  let {
    visible = false,
    disabled = false,
    onenter,
    onescape
  }: {
    visible?: boolean
    disabled?: boolean
    onenter: () => void | Promise<void>
    onescape: () => void
  } = $props()
</script>

{#if visible}
  <div class="hints">
    <button
      type="button"
      class="hint"
      {disabled}
      aria-label="Valider avec Entrée"
      title="Valider (Entrée)"
      onpointerdown={(event) => event.preventDefault()}
      onclick={() => void onenter()}
    >
      <kbd>↵</kbd><span class="key">enter</span><span class="action">valider</span>
    </button>
    <button
      type="button"
      class="hint"
      {disabled}
      aria-label="Annuler avec Échap"
      title="Annuler (Échap)"
      onpointerdown={(event) => event.preventDefault()}
      onclick={onescape}
    >
      <kbd>esc</kbd><span class="action">annuler</span>
    </button>
  </div>
{/if}

<style>
  .hints {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 2px;
  }

  .hint {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    color: var(--muted);
    font: inherit;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .hint:hover:not(:disabled) {
    color: var(--ink);
  }

  .hint:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .hint:disabled {
    cursor: default;
    opacity: 0.5;
  }

  kbd {
    display: inline-flex;
    min-width: 17px;
    height: 16px;
    align-items: center;
    justify-content: center;
    padding: 0 4px;
    font-family: inherit;
    font-size: 10px;
    line-height: 1;
    border: 1px solid rgb(58 54 48 / 22%);
    border-radius: 3px;
  }

  .key,
  .action {
    font-size: 10px;
    line-height: 1;
  }

  .key {
    color: var(--ink);
  }

  .action {
    color: var(--muted);
  }
</style>
