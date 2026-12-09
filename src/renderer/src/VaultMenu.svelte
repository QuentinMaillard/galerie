<script lang="ts">
  import { onMount, tick } from 'svelte'
  import VaultNameForm from './VaultNameForm.svelte'
  import type { Vault } from '../../shared/types'

  let {
    vault,
    vaults,
    missing,
    pending,
    busy,
    onselect,
    onrename,
    onremove,
    onchoose,
    onsubmit,
    oncancel
  }: {
    vault: Vault
    vaults: Vault[]
    missing: boolean
    pending: { path: string; name: string } | null
    busy: boolean
    onselect: (path: string) => void
    onrename: (path: string, name: string) => void
    onremove: (path: string) => void
    onchoose: () => void
    onsubmit: (name: string) => void
    oncancel: () => void
  } = $props()

  let open = $state(false)
  let root = $state<HTMLDivElement | null>(null)
  let panel = $state<HTMLDivElement | null>(null)
  let trigger = $state<HTMLButtonElement | null>(null)
  let renamingPath = $state<string | null>(null)
  let renameValue = $state('')
  let renameInput = $state<HTMLInputElement | null>(null)

  function close(): void {
    open = false
    renamingPath = null
  }

  async function toggle(): Promise<void> {
    open = !open
    if (!open) {
      renamingPath = null
      return
    }
    // Le panneau prend le focus pour que les flèches fonctionnent dès
    // l'ouverture, sans exiger un clic dans la liste.
    await tick()
    panel?.focus()
  }

  function select(path: string): void {
    close()
    onselect(path)
  }

  async function startRename(candidate: Vault): Promise<void> {
    renamingPath = candidate.path
    renameValue = candidate.name
    await tick()
    renameInput?.focus()
    renameInput?.select()
  }

  function confirmRename(): void {
    if (renamingPath === null) {
      return
    }
    onrename(renamingPath, renameValue)
    renamingPath = null
  }

  function cancelRename(): void {
    renamingPath = null
  }

  function onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      if (renamingPath !== null) {
        cancelRename()
      } else {
        close()
        trigger?.focus()
      }
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    // Dans le champ de renommage, les flèches déplacent le curseur.
    if (event.target instanceof HTMLInputElement) {
      return
    }
    const buttons = [...(panel?.querySelectorAll<HTMLButtonElement>('[data-vault-open]') ?? [])]
    if (buttons.length === 0) {
      return
    }
    event.preventDefault()
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const step = event.key === 'ArrowDown' ? 1 : -1
    const next =
      current === -1
        ? step === 1
          ? 0
          : buttons.length - 1
        : (current + step + buttons.length) % buttons.length
    buttons[next].focus()
  }

  onMount(() => {
    function onPointerDown(event: PointerEvent): void {
      if (!open) {
        return
      }
      if (!root?.contains(event.target as Node)) {
        close()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  })
</script>

<div class="vault-menu" bind:this={root}>
  <button
    type="button"
    class="vault-trigger"
    bind:this={trigger}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={missing ? 'Coffres — dossier introuvable' : 'Coffres'}
    title={missing ? 'Coffres — dossier introuvable' : 'Coffres'}
    onclick={toggle}
  >
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <rect
        x="1.5"
        y="3"
        width="13"
        height="10"
        rx="1"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
      />
      <circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1" />
      <path d="M8 10.2v1.2" stroke="currentColor" stroke-width="1" />
      <path d="M4.5 3v10" stroke="currentColor" stroke-width="1" opacity="0.35" />
    </svg>
  </button>

  {#if open}
    <div
      class="panel"
      bind:this={panel}
      role="menu"
      aria-label="Coffres"
      tabindex="-1"
      onkeydown={onPanelKeydown}
    >
      <ul>
        {#each vaults as candidate (candidate.path)}
          <li class:current={candidate.path === vault.path}>
            <button
              type="button"
              class="vault-open"
              role="menuitem"
              data-vault-open
              onclick={() => select(candidate.path)}
            >
              <span class="name">{candidate.name}</span>
              <span class="path">{candidate.path}</span>
            </button>
            {#if renamingPath === candidate.path}
              <form
                class="rename"
                onsubmit={(event) => {
                  event.preventDefault()
                  confirmRename()
                }}
              >
                <input
                  bind:this={renameInput}
                  bind:value={renameValue}
                  aria-label="Nom du coffre"
                  onkeydown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault()
                      event.stopPropagation()
                      cancelRename()
                    }
                  }}
                />
                <button type="submit">Valider</button>
                <button type="button" onclick={cancelRename}>Annuler</button>
              </form>
            {:else}
              <span class="actions">
                <button type="button" onclick={() => void startRename(candidate)}>
                  Renommer
                </button>
                <button type="button" onclick={() => onremove(candidate.path)}>
                  Retirer
                </button>
              </span>
            {/if}
          </li>
        {/each}
      </ul>

      <div class="footer">
        {#if pending}
          <VaultNameForm
            path={pending.path}
            initialName={pending.name}
            {busy}
            {onsubmit}
            {oncancel}
          />
        {:else}
          <button type="button" class="choose" onclick={onchoose}>
            Ouvrir un dossier…
          </button>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .vault-menu {
    position: relative;
    display: inline-flex;
  }

  .vault-trigger {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    padding: 0;
    color: var(--muted);
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .vault-trigger:hover {
    color: var(--ink);
  }

  .vault-trigger:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .vault-trigger svg {
    display: block;
  }

  .panel:focus {
    outline: none;
  }

  .panel {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    left: auto;
    z-index: 3;
    min-width: min(280px, calc(100vw - 64px));
    max-width: min(420px, calc(100vw - 64px));
    padding: 6px 0;
    background: var(--paper);
    border: 1px solid rgb(58 54 48 / 18%);
  }

  ul {
    max-height: 50vh;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  li {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 4px 12px 4px 10px;
    border-left: 1px solid transparent;
  }

  li.current {
    border-left-color: var(--ink);
  }

  .vault-open {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 4px 0;
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .vault-open .name {
    color: var(--ink);
    font-family: var(--serif);
    font-size: 13px;
  }

  .vault-open .path {
    overflow: hidden;
    color: var(--muted);
    font-size: 10px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .vault-open:focus-visible,
  .actions button:focus-visible,
  .choose:focus-visible,
  .rename button:focus-visible,
  .rename input:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .actions {
    display: inline-flex;
    gap: 8px;
    opacity: 0;
    transition: opacity var(--dur-touch) var(--ease-settle);
  }

  li:hover .actions,
  li:focus-within .actions {
    opacity: 1;
  }

  .actions button,
  .choose,
  .rename button {
    padding: 2px 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 11px;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .actions button:hover,
  .choose:hover,
  .rename button:hover {
    color: var(--ink);
  }

  .rename {
    display: flex;
    flex: 1;
    gap: 6px;
    align-items: center;
  }

  .rename input {
    min-width: 0;
    flex: 1;
    padding: 3px 5px;
    color: var(--ink);
    font-family: var(--serif);
    font-size: 12px;
    background: none;
    border: 1px solid rgb(58 54 48 / 28%);
  }

  .footer {
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid rgb(58 54 48 / 12%);
  }

  .choose {
    padding: 6px 16px;
  }
</style>
