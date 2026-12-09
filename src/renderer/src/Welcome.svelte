<script lang="ts">
  import VaultNameForm from './VaultNameForm.svelte'
  import type { Vault } from '../../shared/types'

  let {
    vaults,
    missingPath,
    pending,
    busy,
    onopen,
    onchoose,
    onretry,
    onsubmit,
    oncancel
  }: {
    vaults: Vault[]
    missingPath: string | null
    pending: { path: string; name: string } | null
    busy: boolean
    onopen: (path: string) => void
    onchoose: () => void
    onretry: (path: string) => void
    onsubmit: (name: string) => void
    oncancel: () => void
  } = $props()
</script>

<div class="welcome">
  <h1>Galerie</h1>

  {#if vaults.length === 0}
    <p class="lead">Ouvrir un dossier pour commencer.</p>
  {:else}
    <p class="lead">Choisir un coffre.</p>
    <ul class="vaults">
      {#each vaults as vault (vault.path)}
        <li class:missing={vault.path === missingPath}>
          <button
            type="button"
            class="open"
            disabled={busy}
            onclick={() => onopen(vault.path)}
          >
            <span class="name">{vault.name}</span>
            <span class="path">{vault.path}</span>
          </button>
          {#if vault.path === missingPath}
            <p class="missing-note">Dossier introuvable</p>
            <div class="missing-actions">
              <button type="button" disabled={busy} onclick={() => onretry(vault.path)}>
                Réessayer
              </button>
              <button type="button" disabled={busy} onclick={onchoose}>
                Choisir un autre coffre
              </button>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  {#if pending}
    <VaultNameForm
      path={pending.path}
      initialName={pending.name}
      {busy}
      {onsubmit}
      {oncancel}
    />
  {:else}
    <button type="button" class="choose" disabled={busy} onclick={onchoose}>
      Ouvrir un dossier…
    </button>
  {/if}
</div>

<style>
  .welcome {
    display: flex;
    flex-direction: column;
    gap: 18px;
    align-items: flex-start;
    max-width: 520px;
    margin: 0 auto;
    padding: 96px 32px;
  }

  h1 {
    margin: 0;
    font-family: var(--serif);
    font-size: 28px;
    font-weight: 400;
  }

  .lead {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
  }

  .vaults {
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .vaults li {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 0;
    border-top: 1px solid rgb(58 54 48 / 12%);
  }

  .vaults li:last-child {
    border-bottom: 1px solid rgb(58 54 48 / 12%);
  }

  .open {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 0;
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .open .name {
    color: var(--ink);
    font-family: var(--serif);
    font-size: 16px;
  }

  .open .path {
    overflow: hidden;
    color: var(--muted);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .missing .open .name {
    color: var(--muted);
  }

  .missing-note {
    margin: 0;
    color: var(--muted);
    font-size: 11px;
    letter-spacing: 0.03em;
  }

  .missing-actions {
    display: flex;
    gap: 14px;
  }

  .missing-actions button,
  .choose {
    padding: 2px 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .missing-actions button:hover:not(:disabled),
  .choose:hover:not(:disabled) {
    color: var(--ink);
  }

  .open:focus-visible,
  .missing-actions button:focus-visible,
  .choose:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
