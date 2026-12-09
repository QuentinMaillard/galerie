<script lang="ts">
  let {
    query,
    onquery
  }: {
    query: string
    onquery: (value: string) => void
  } = $props()
</script>

<input
  type="search"
  value={query}
  placeholder="Rechercher"
  aria-label="Rechercher dans la collection"
  spellcheck="false"
  oninput={(event) => onquery(event.currentTarget.value)}
/>

<style>
  input {
    width: 180px;
    padding: 4px 0;
    color: var(--ink);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 0;
    border-bottom: 1px solid rgb(139 133 123 / 40%);
    outline: none;
    transition: border-bottom-color var(--dur-touch) var(--ease-settle);
  }

  input:focus {
    border-bottom-color: var(--ink);
  }

  input::placeholder {
    color: var(--muted);
  }

  /* La croix native de Safari reste discrète, sans bouton ajouté. */
  input::-webkit-search-cancel-button {
    opacity: 0.4;
  }
</style>
