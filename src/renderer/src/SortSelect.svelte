<script lang="ts">
  import type { SortKey } from './library/sort'

  let {
    sort,
    onsort
  }: {
    sort: SortKey
    onsort: (sort: SortKey) => void
  } = $props()

  const OPTIONS: Array<{ value: SortKey; label: string }> = [
    { value: 'addedAt', label: 'Date d’ajout' },
    { value: 'artist', label: 'Artiste' },
    { value: 'type', label: 'Type' },
    { value: 'movement', label: 'Mouvement' },
    { value: 'title', label: 'Titre' },
    { value: 'random', label: 'Aléatoire' }
  ]
</script>

<label class="sort">
  <span>Trier</span>
  <select
    value={sort}
    aria-label="Trier la galerie"
    onchange={(event) => onsort(event.currentTarget.value as SortKey)}
  >
    {#each OPTIONS as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
</label>

<style>
  .sort {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    color: var(--muted);
    font-size: 12px;
  }

  select {
    padding: 2px 0;
    color: var(--ink);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 0;
    border-bottom: 1px solid transparent;
    cursor: pointer;
    transition: border-bottom-color var(--dur-touch) var(--ease-settle);
  }

  select:hover,
  select:focus-visible {
    border-bottom-color: rgb(139 133 123 / 40%);
    outline: none;
  }
</style>
