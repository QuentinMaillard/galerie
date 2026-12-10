<script module lang="ts">
  let nextId = 0
</script>

<script lang="ts">
  import { tick } from 'svelte'
  import KeyHints from './KeyHints.svelte'
  import SuggestionHint from './SuggestionHint.svelte'
  import { EditableDraft } from './editableDraft.svelte'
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
  let titleEl = $state<HTMLTextAreaElement>()
  let inputEl = $state<HTMLInputElement>()

  const editable = new EditableDraft({
    value: () => value,
    disabled: () => disabled,
    oncommit: (next) => oncommit(next),
    blur: () => (titleEl ?? inputEl)?.blur(),
    errorLabel: 'Champ non enregistré'
  })

  // Le brouillon ne suit la valeur du parent que tant que rien n'a été saisi.
  $effect(() => {
    editable.sync()
  })

  // Un titre long doit rester entièrement lisible : le textarea grandit avec
  // son contenu au lieu de défiler horizontalement.
  $effect(() => {
    editable.draft
    void tick().then(() => {
      if (!titleEl) {
        return
      }
      titleEl.style.height = 'auto'
      titleEl.style.height = `${titleEl.scrollHeight}px`
    })
  })
</script>

<div class="field" class:title-field={variant === 'title'}>
  {#if variant === 'title'}
    <textarea
      id={id}
      class="title-input"
      aria-label="Titre"
      rows="1"
      {disabled}
      bind:value={editable.draft}
      bind:this={titleEl}
      {placeholder}
      onfocus={() => (editable.focused = true)}
      onblur={() => (editable.focused = false)}
      oninput={editable.touch}
      onkeydown={editable.onkeydown}
    ></textarea>
  {:else}
    <label class="label" for={id}>{label}</label>
    <input
      {id}
      class="text-input"
      type="text"
      {disabled}
      bind:value={editable.draft}
      bind:this={inputEl}
      {placeholder}
      list={listId}
      onfocus={() => (editable.focused = true)}
      onblur={() => (editable.focused = false)}
      oninput={editable.touch}
      onkeydown={editable.onkeydown}
    />
  {/if}

  <KeyHints
    visible={editable.hintsVisible}
    {disabled}
    onenter={editable.validate}
    onescape={editable.cancel}
  />

  {#if editable.focused && suggestion}
    <SuggestionHint {suggestion} />
  {/if}

  {#if editable.failed}
    <button type="button" class="retry" onclick={() => void editable.commit(true)}>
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
