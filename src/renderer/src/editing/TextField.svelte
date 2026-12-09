<script module lang="ts">
  let nextId = 0
</script>

<script lang="ts">
  import { tick } from 'svelte'
  import KeyHints from './KeyHints.svelte'
  import SuggestionHint from './SuggestionHint.svelte'
  import type { FieldSuggestion } from './suggestion'

  let {
    label = '',
    value,
    placeholder = '',
    suggestions = [],
    variant = 'field',
    disabled = false,
    listId = undefined,
    suggestion = null,
    oncommit
  }: {
    label?: string
    value: string
    placeholder?: string
    suggestions?: readonly string[]
    variant?: 'title' | 'field'
    disabled?: boolean
    listId?: string
    suggestion?: FieldSuggestion | null
    oncommit: (value: string) => Promise<void>
  } = $props()

  const id = `editable-${++nextId}`
  // Le brouillon ne suit la valeur du parent qu'à l'initialisation et quand le
  // champ n'est ni focalisé ni modifié.
  // svelte-ignore state_referenced_locally
  let draft = $state(value)
  let focused = $state(false)
  let failed = $state(false)
  // Tant qu'une saisie diffère du fichier, une lecture tardive ne doit pas
  // l'écraser ; après succès, la valeur du parent rattrape le brouillon.
  let dirty = $state(false)
  let titleEl = $state<HTMLTextAreaElement>()
  let inputEl = $state<HTMLInputElement>()
  const hintsVisible = $derived(focused || dirty || failed)

  $effect(() => {
    // Si les métadonnées arrivent après le montage du champ, le titre doit
    // apparaître même si l'utilisateur a déjà cliqué dedans : seule une saisie
    // réelle (dirty) protège le brouillon.
    if (!dirty) {
      draft = value
    }
  })

  // Un titre long doit rester entièrement lisible : le textarea grandit avec
  // son contenu au lieu de défiler horizontalement.
  $effect(() => {
    draft
    void tick().then(() => {
      if (!titleEl) {
        return
      }
      titleEl.style.height = 'auto'
      titleEl.style.height = `${titleEl.scrollHeight}px`
    })
  })

  async function commit(force = false): Promise<void> {
    if (disabled || (!force && draft === value)) {
      return
    }
    const submitted = draft
    failed = false
    try {
      await oncommit(submitted)
      if (draft === submitted) {
        dirty = false
      }
    } catch (error) {
      console.error('Champ non enregistré', error)
      failed = true
    }
  }

  function blurActive(): void {
    ;(titleEl ?? inputEl)?.blur()
  }

  async function validate(): Promise<void> {
    await commit()
    if (!failed) {
      blurActive()
    }
  }

  function cancel(): void {
    draft = value
    dirty = false
    failed = false
    blurActive()
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      void validate()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
  }
</script>

<div class="field" class:title-field={variant === 'title'}>
  {#if variant === 'title'}
    <textarea
      id={id}
      class="title-input"
      aria-label="Titre"
      rows="1"
      {disabled}
      bind:value={draft}
      bind:this={titleEl}
      {placeholder}
      onfocus={() => (focused = true)}
      onblur={() => (focused = false)}
      oninput={() => {
        failed = false
        dirty = draft !== value
      }}
      {onkeydown}
    ></textarea>
  {:else}
    <label class="label" for={id}>{label}</label>
    <input
      {id}
      class="text-input"
      type="text"
      {disabled}
      bind:value={draft}
      bind:this={inputEl}
      {placeholder}
      list={listId}
      onfocus={() => (focused = true)}
      onblur={() => (focused = false)}
      oninput={() => {
        failed = false
        dirty = draft !== value
      }}
      {onkeydown}
    />
  {/if}

  <KeyHints visible={hintsVisible} {disabled} onenter={validate} onescape={cancel} />

  {#if focused && suggestion}
    <SuggestionHint {suggestion} />
  {/if}

  {#if failed}
    <button type="button" class="retry" onclick={() => void commit(true)}>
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

  .title-input,
  .text-input {
    width: 100%;
    padding: 0;
    color: var(--ink);
    font: inherit;
    background: none;
    border: 0;
    border-bottom: 1px solid transparent;
    border-radius: 0;
    outline: none;
    transition: border-bottom-color var(--dur-touch) var(--ease-settle);
  }

  .title-input {
    display: block;
    min-height: 1.25em;
    overflow: hidden;
    font-family: var(--serif);
    font-size: 23px;
    font-weight: 400;
    line-height: 1.25;
    white-space: pre-wrap;
    overflow-wrap: break-word;
    resize: none;
    field-sizing: content;
  }

  .text-input {
    font-size: 14px;
    line-height: 1.5;
  }

  .title-input::placeholder,
  .text-input::placeholder {
    color: var(--muted);
  }

  .title-input:focus,
  .text-input:focus {
    border-bottom-color: rgb(58 54 48 / 30%);
  }

  .title-input:disabled,
  .text-input:disabled {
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
