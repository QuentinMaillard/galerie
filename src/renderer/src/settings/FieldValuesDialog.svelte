<script lang="ts">
  import { tick } from 'svelte'
  import type { CustomField } from '../../../shared/fields'
  import type { FieldValue } from '../../../shared/fieldValues'

  let {
    field,
    values = null,
    error = null,
    notice = null,
    onedit,
    onclose
  }: {
    field: CustomField
    // Null tant que le coffre n'a pas répondu : la modale s'ouvre tout de suite.
    values?: FieldValue[] | null
    error?: string | null
    // Bilan partiel d'une correction : certaines œuvres ont résisté.
    notice?: string | null
    // Rend le message d'échec à afficher, ou null si la correction a réussi.
    onedit: (from: string, to: string | null) => Promise<string | null>
    onclose: () => void
  } = $props()

  let editing = $state<string | null>(null)
  let draft = $state('')
  let busy = $state(false)
  let localError = $state<string | null>(null)
  let input = $state<HTMLInputElement | null>(null)

  const message = $derived(localError ?? error)

  async function startRename(value: string): Promise<void> {
    editing = value
    draft = value
    localError = null
    await tick()
    input?.select()
  }

  function cancelRename(): void {
    editing = null
    draft = ''
    localError = null
  }

  async function submitRename(value: string): Promise<void> {
    const next = draft.trim()
    if (!next || busy) {
      return
    }
    if (next === value) {
      cancelRename()
      return
    }
    busy = true
    localError = null
    const failure = await onedit(value, next)
    busy = false
    if (failure) {
      localError = failure
      return
    }
    cancelRename()
  }

  async function remove(value: FieldValue): Promise<void> {
    const works = value.count === 1 ? '1 œuvre' : `${value.count} œuvres`
    if (
      !confirm(
        `Supprimer la valeur « ${value.value} » sur ${works} ? Le tag sera retiré des fichiers.`
      )
    ) {
      return
    }
    busy = true
    localError = null
    const failure = await onedit(value.value, null)
    busy = false
    if (failure) {
      localError = failure
    }
  }
</script>

<dialog class="backdrop" open aria-modal="true" aria-labelledby="field-values-title">
  <div class="sheet">
    <h2 id="field-values-title">Valeurs de {field.label}</h2>
    <p class="hint">
      Corriger une valeur la change sur toutes les œuvres qui la portent. Les
      autres métadonnées ne sont pas touchées.
    </p>

    {#if values === null}
      <p class="empty" role="status">Chargement des valeurs…</p>
    {:else if values.length === 0}
      <p class="empty">Aucune valeur dans ce coffre pour ce champ.</p>
    {:else}
      <ul class="values">
        {#each values as value (value.value)}
          <li>
            <div class="value-row">
              <span class="value-name">{value.value}</span>
              <span class="value-count">
                {value.count === 1 ? '1 œuvre' : `${value.count} œuvres`}
              </span>
              <button
                type="button"
                class="icon"
                disabled={busy}
                title={`Renommer « ${value.value} »`}
                aria-label={`Renommer ${value.value}`}
                onclick={() => void startRename(value.value)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M11.3 2.1l1.6 1.6-7.6 7.6-2.1.5.5-2.1 7.6-7.6z" />
                </svg>
              </button>
              <button
                type="button"
                class="icon"
                disabled={busy}
                title={`Supprimer « ${value.value} »`}
                aria-label={`Supprimer ${value.value}`}
                onclick={() => void remove(value)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.5 8h6l.5-8" />
                </svg>
              </button>
            </div>
            {#if editing === value.value}
              <form
                class="edit-row"
                onsubmit={(event) => {
                  event.preventDefault()
                  void submitRename(value.value)
                }}
              >
                <input
                  bind:this={input}
                  bind:value={draft}
                  type="text"
                  aria-label={`Nouvelle valeur pour ${value.value}`}
                  disabled={busy}
                />
                <button type="submit" class="action" disabled={busy}>Renommer</button>
                <button type="button" class="action" disabled={busy} onclick={cancelRename}>
                  Annuler
                </button>
              </form>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if message}
      <p class="error" role="alert">{message}</p>
    {/if}
    {#if notice}
      <p class="notice" role="status">{notice}</p>
    {/if}

    <div class="actions">
      <button type="button" class="action" disabled={busy} onclick={onclose}>Fermer</button>
    </div>
  </div>
</dialog>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 22;
    display: grid;
    width: 100%;
    max-width: none;
    height: 100%;
    max-height: none;
    margin: 0;
    padding: 24px;
    place-items: center;
    background: rgb(58 54 48 / 28%);
    border: 0;
  }

  .sheet {
    width: min(440px, 100%);
    max-height: calc(100vh - 48px);
    padding: 24px;
    overflow: auto;
    background: var(--paper);
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 4px;
    box-shadow: 0 18px 60px rgb(58 54 48 / 18%);
  }

  h2 {
    margin: 0 0 10px;
    font-family: var(--display);
    font-size: 22px;
    font-weight: 500;
    text-align: center;
  }

  .hint {
    margin: 0 0 16px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
  }

  .values {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
  }

  .value-row {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 4px 0;
    border-bottom: 1px solid rgb(58 54 48 / 8%);
  }

  .value-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 13px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .value-count {
    color: var(--muted);
    font-size: 11px;
    white-space: nowrap;
  }

  .icon {
    display: grid;
    padding: 4px;
    color: var(--muted);
    background: none;
    border: 0;
    border-radius: 3px;
    cursor: pointer;
    place-items: center;
  }

  .icon:hover:not(:disabled) {
    color: var(--ink);
  }

  .icon:disabled {
    cursor: default;
    opacity: 0.4;
  }

  .icon:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 1px;
  }

  .icon svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentcolor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.2;
  }

  .edit-row {
    display: flex;
    gap: 6px;
    padding: 6px 0;
  }

  .edit-row input {
    flex: 1;
    min-width: 0;
    padding: 3px 6px;
    color: var(--ink);
    font-family: inherit;
    font-size: 13px;
    background: transparent;
    border: 1px solid rgb(58 54 48 / 22%);
    border-radius: 3px;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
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
  }

  .action:disabled {
    cursor: default;
    opacity: 0.5;
  }

  .action:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .empty {
    margin: 0 0 16px;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
  }

  .error {
    margin: 0 0 12px;
    color: #8a3a2f;
    font-size: 12px;
  }

  .notice {
    margin: 0 0 12px;
    color: var(--muted);
    font-size: 12px;
  }
</style>
