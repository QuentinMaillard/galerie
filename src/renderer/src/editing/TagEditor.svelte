<script module lang="ts">
  let nextId = 0
</script>

<script lang="ts">
  import KeyHints from './KeyHints.svelte'
  import SuggestionHint from './SuggestionHint.svelte'
  import type { FieldSuggestion } from './suggestion'

  let {
    tags,
    suggestions = [],
    disabled = false,
    listId = undefined,
    suggestion = null,
    onchange
  }: {
    tags: readonly string[]
    suggestions?: readonly string[]
    disabled?: boolean
    listId?: string
    suggestion?: FieldSuggestion | null
    onchange: (tags: string[]) => Promise<void>
  } = $props()

  const id = `tags-${++nextId}`
  // Le brouillon local garde les tags affichés même si l'écriture échoue : la
  // saisie n'est jamais perdue, et le bouton de réessai renvoie cet état. Le
  // composant est remonté à chaque changement d'œuvre.
  // svelte-ignore state_referenced_locally
  let draft = $state<string[]>([...tags])
  let input = $state('')
  let failed = $state(false)
  let focused = $state(false)
  let inputEl = $state<HTMLInputElement>()
  const hintsVisible = $derived(focused || input.trim().length > 0 || failed)
  // Les métadonnées arrivent après le montage : on recale le brouillon quand
  // la source change, sauf si une saisie non enregistrée doit être conservée.
  // svelte-ignore state_referenced_locally
  let syncedTags = tags
  $effect(() => {
    if (tags === syncedTags) {
      return
    }
    syncedTags = tags
    if (!failed) {
      draft = [...tags]
    }
  })

  function add(): void {
    const tag = input.trim()
    if (!tag) {
      return
    }
    input = ''
    if (draft.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
      return
    }
    draft = [...draft, tag]
    void persist(draft)
  }

  function remove(tag: string): void {
    draft = draft.filter((existing) => existing !== tag)
    void persist(draft)
  }

  async function persist(next: string[]): Promise<void> {
    if (disabled) {
      return
    }
    failed = false
    try {
      await onchange(next)
    } catch (error) {
      console.error('Tags non enregistrés', error)
      failed = true
    }
  }

  function cancel(): void {
    input = ''
    // Un échec d'écriture reste visible : Échap annule la saisie, pas
    // l'enregistrement en attente.
    inputEl?.blur()
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      add()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
  }
</script>

<div class="field">
  <label class="label" for={id}>Tags</label>

  {#if draft.length > 0}
    <ul class="tags">
      {#each draft as tag (tag)}
        <li>
          <span>{tag}</span>
          <button
            type="button"
            class="remove"
            {disabled}
            aria-label={`Retirer le tag ${tag}`}
            title={`Retirer le tag ${tag}`}
            onclick={() => remove(tag)}
          >
            ×
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  <input
    {id}
    class="tag-input"
    type="text"
    placeholder="Ajouter un tag…"
    {disabled}
    bind:value={input}
    bind:this={inputEl}
    list={listId}
    onfocus={() => (focused = true)}
    onblur={() => (focused = false)}
    {onkeydown}
  />

  <KeyHints visible={hintsVisible} {disabled} onenter={add} onescape={cancel} />

  {#if focused && suggestion}
    <SuggestionHint {suggestion} />
  {/if}

  {#if failed}
    <button type="button" class="retry" onclick={() => void persist(draft)}>
      non enregistré
    </button>
  {/if}
</div>

{#if listId}
  <datalist id={listId}>
    {#each suggestions as suggestion (suggestion)}
      <option value={suggestion}></option>
    {/each}
  </datalist>
{/if}

<style>
  .field {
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

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tags li {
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

  .tag-input {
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

  .tag-input::placeholder {
    color: var(--muted);
  }

  .tag-input:focus {
    border-bottom-color: rgb(58 54 48 / 30%);
  }

  .tag-input:disabled {
    color: var(--muted);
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
