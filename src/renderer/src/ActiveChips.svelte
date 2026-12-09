<script lang="ts">
  let {
    chips
  }: {
    chips: ReadonlyArray<{ label: string; onremove: () => void }>
  } = $props()
</script>

{#if chips.length > 0}
  <div class="chips" role="group" aria-label="Filtres actifs">
    {#each chips as chip}
      <button
        type="button"
        class="chip"
        aria-label={`Retirer le filtre ${chip.label}`}
        onclick={chip.onremove}
      >
        {chip.label}
        <span aria-hidden="true">×</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 4px 32px 0;
  }

  .chip {
    display: inline-flex;
    gap: 5px;
    align-items: baseline;
    padding: 2px 7px;
    color: var(--muted);
    font-family: inherit;
    font-size: 11px;
    background: rgb(58 54 48 / 4%);
    border: 0;
    border-radius: 2px;
    cursor: pointer;
    transition:
      color var(--dur-touch) var(--ease-settle),
      background-color var(--dur-touch) var(--ease-settle);
  }

  .chip:hover,
  .chip:focus-visible {
    color: var(--ink);
    outline: none;
  }

  .chip span {
    color: rgb(58 54 48 / 35%);
  }
</style>
