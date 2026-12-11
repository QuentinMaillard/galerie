<script module lang="ts">
  let nextId = 0
</script>

<script lang="ts">
  import KeyHints from './KeyHints.svelte'
  import SuggestionHint from './SuggestionHint.svelte'
  import type { FieldSuggestion } from './suggestion'

  let {
    label,
    values,
    options,
    disabled = false,
    suggestion = null,
    onchange
  }: {
    label: string
    values: readonly string[]
    options: readonly string[]
    disabled?: boolean
    suggestion?: FieldSuggestion | null
    onchange: (values: string[]) => Promise<void>
  } = $props()

  const id = `multiselect-${++nextId}`
  const listId = `${id}-options`

  // Le brouillon local garde les valeurs affichées même si l'écriture échoue :
  // la saisie n'est jamais perdue, et le bouton de réessai renvoie cet état.
  // svelte-ignore state_referenced_locally
  let draft = $state<string[]>([...values])
  let query = $state('')
  let open = $state(false)
  let failed = $state(false)
  // Message du refus (mot-clé trop long, champ inconnu…) : « non enregistré »
  // seul ne dirait pas à l'amateur quoi corriger.
  let errorMessage = $state<string | null>(null)
  let focused = $state(false)
  let inputEl = $state<HTMLInputElement>()
  const hintsVisible = $derived(focused || query.trim().length > 0 || failed)
  // Les métadonnées arrivent après le montage : on recale le brouillon quand
  // la source change, sauf si une saisie non enregistrée doit être conservée.
  // svelte-ignore state_referenced_locally
  let syncedValues = values
  $effect(() => {
    if (values === syncedValues) {
      return
    }
    syncedValues = values
    if (!failed) {
      draft = [...values]
    }
  })

  const filtered = $derived.by(() => {
    const needle = query.trim().toLowerCase()
    return options.filter((option) => {
      const key = option.toLowerCase()
      if (draft.some((value) => value.toLowerCase() === key)) {
        return false
      }
      return needle === '' || key.includes(needle)
    })
  })

  const creatable = $derived.by(() => {
    const value = query.trim()
    if (!value) {
      return false
    }
    const key = value.toLowerCase()
    return (
      !draft.some((selected) => selected.toLowerCase() === key) &&
      !options.some((option) => option.toLowerCase() === key)
    )
  })

  function add(value: string): void {
    const option = value.trim()
    if (!option || disabled) {
      return
    }
    if (draft.some((selected) => selected.toLowerCase() === option.toLowerCase())) {
      query = ''
      return
    }
    draft = [...draft, option]
    query = ''
    open = true
    void persist(draft)
  }

  function remove(value: string): void {
    draft = draft.filter((selected) => selected !== value)
    void persist(draft)
  }

  async function persist(next: string[]): Promise<void> {
    if (disabled) {
      return
    }
    failed = false
    errorMessage = null
    try {
      await onchange([...next])
    } catch (error) {
      console.error('Valeurs non enregistrées', error)
      failed = true
      const message = error instanceof Error ? error.message : ''
      errorMessage =
        message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') || null
    }
  }

  function confirm(): void {
    // Sans requête, Entrée ne doit pas choisir silencieusement la première
    // option de la liste : c'est une action explicite de l'utilisateur.
    if (!query.trim()) {
      return
    }
    if (filtered.length > 0) {
      add(filtered[0])
    } else if (creatable) {
      add(query)
    }
  }

  function cancel(): void {
    query = ''
    open = false
    // Un échec d'écriture reste visible : Échap annule la recherche, pas
    // l'enregistrement en attente.
    inputEl?.blur()
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      confirm()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
  }
</script>

<div class="field">
  <label class="label" for={id}>{label}</label>

  {#if draft.length > 0}
    <ul class="values">
      {#each draft as value (value)}
        <li>
          <span>{value}</span>
          <button
            type="button"
            class="remove"
            {disabled}
            aria-label={`Retirer ${value}`}
            title={`Retirer ${value}`}
            onclick={() => remove(value)}
          >
            ×
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  <input
    {id}
    class="select-input"
    type="text"
    placeholder="Rechercher ou ajouter…"
    role="combobox"
    aria-autocomplete="list"
    aria-expanded={open}
    aria-controls={listId}
    autocomplete="off"
    {disabled}
    bind:value={query}
    bind:this={inputEl}
    oninput={() => {
      open = true
    }}
    onfocus={() => {
      focused = true
      open = true
    }}
    onblur={() => {
      focused = false
      open = false
    }}
    {onkeydown}
  />

  <KeyHints visible={hintsVisible} {disabled} onenter={confirm} onescape={cancel} />

  {#if focused && suggestion}
    <SuggestionHint {suggestion} />
  {/if}

  {#if open && (filtered.length > 0 || creatable)}
    <ul id={listId} class="options" role="listbox">
      {#each filtered as option (option)}
        <li>
          <button
            type="button"
            role="option"
            aria-selected="false"
            onpointerdown={(event) => event.preventDefault()}
            onclick={() => add(option)}
          >
            {option}
          </button>
        </li>
      {/each}
      {#if creatable}
        <li>
          <button
            type="button"
            class="create"
            onpointerdown={(event) => event.preventDefault()}
            onclick={() => add(query)}
          >
            Créer « {query.trim()} »
          </button>
        </li>
      {/if}
    </ul>
  {/if}

  {#if failed}
    {#if errorMessage}
      <p class="failure" role="alert">{errorMessage}</p>
    {/if}
    <button type="button" class="retry" onclick={() => void persist(draft)}>
      non enregistré
    </button>
  {/if}
</div>

<style>
  .field {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .label {
    color: var(--muted);
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .values {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .values li {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 4px 2px 9px;
    font-size: 12px;
    border: 1px solid rgb(58 54 48 / 18%);
    border-radius: 999px;
  }

  .remove {
    display: inline-flex;
    width: 18px;
    height: 18px;
    align-items: center;
    justify-content: center;
    padding: 0;
    color: var(--muted);
    font-size: 13px;
    line-height: 1;
    background: none;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .remove:hover:not(:disabled) {
    color: var(--ink);
  }

  .remove:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 1px;
  }

  .select-input {
    width: 100%;
    padding: 0;
    color: var(--ink);
    font-size: 14px;
    line-height: 1.5;
    background: none;
    border: 0;
    border-bottom: 1px solid transparent;
    border-radius: 0;
    outline: none;
    transition: border-bottom-color var(--dur-touch) var(--ease-settle);
  }

  .select-input::placeholder {
    color: var(--muted);
  }

  .select-input:focus {
    border-bottom-color: rgb(58 54 48 / 30%);
  }

  .select-input:disabled {
    color: var(--muted);
  }

  .options {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    z-index: 2;
    max-height: 210px;
    margin: 4px 0 0;
    padding: 4px 0;
    overflow-y: auto;
    list-style: none;
    background: var(--paper);
    border: 1px solid rgb(58 54 48 / 16%);
    border-radius: 3px;
    box-shadow: 0 8px 24px rgb(58 54 48 / 8%);
  }

  .options button {
    width: 100%;
    padding: 5px 10px;
    color: var(--ink);
    font-size: 13px;
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
    transition: background-color var(--dur-touch) var(--ease-settle);
  }

  .options button:hover,
  .options button:focus-visible {
    background: rgb(58 54 48 / 6%);
    outline: none;
  }

  .options .create {
    color: var(--muted);
    font-style: italic;
  }

  .failure {
    margin: 0;
    color: var(--ink);
    font-size: 11px;
    line-height: 1.4;
  }

  .retry {
    align-self: flex-start;
    padding: 0;
    color: var(--muted);
    font-size: 11px;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .retry:hover {
    color: var(--ink);
  }

  .retry:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }
</style>
