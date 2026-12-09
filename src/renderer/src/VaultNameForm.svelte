<script lang="ts">
  import { onMount } from 'svelte'

  let {
    path,
    initialName,
    busy,
    onsubmit,
    oncancel
  }: {
    path: string
    initialName: string
    busy: boolean
    onsubmit: (name: string) => void
    oncancel: () => void
  } = $props()

  // Préremplissage volontaire : le nom proposé peut être corrigé sur place.
  // svelte-ignore state_referenced_locally
  let name = $state(initialName)
  let input = $state<HTMLInputElement | null>(null)

  onMount(() => input?.focus())

  function submit(event: SubmitEvent): void {
    event.preventDefault()
    if (!busy) {
      onsubmit(name)
    }
  }

  function keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      // Annuler le nom ne doit pas refermer le panneau des coffres.
      event.stopPropagation()
      oncancel()
    }
  }
</script>

<form class="vault-name" onsubmit={submit}>
  <p class="path">{path}</p>
  <label>
    <span>Nom du coffre</span>
    <input
      bind:this={input}
      bind:value={name}
      disabled={busy}
      onkeydown={keydown}
    />
  </label>
  <div class="actions">
    <button type="submit" disabled={busy}>Ouvrir</button>
    <button type="button" onclick={oncancel} disabled={busy}>Annuler</button>
  </div>
</form>

<style>
  .vault-name {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 16px;
  }

  .path {
    margin: 0;
    overflow: hidden;
    color: var(--muted);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    color: var(--muted);
    font-size: 11px;
    letter-spacing: 0.04em;
  }

  input {
    padding: 4px 6px;
    color: var(--ink);
    font-family: var(--serif);
    font-size: 14px;
    background: none;
    border: 1px solid rgb(58 54 48 / 28%);
  }

  input:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .actions {
    display: flex;
    gap: 12px;
  }

  button {
    padding: 2px 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 0;
    cursor: pointer;
  }

  button:hover:not(:disabled) {
    color: var(--ink);
  }

  button:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
