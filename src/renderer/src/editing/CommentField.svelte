<script lang="ts">
  import KeyHints from './KeyHints.svelte'

  let {
    value,
    disabled = false,
    oncommit
  }: {
    value: string
    disabled?: boolean
    oncommit: (value: string) => Promise<void>
  } = $props()

  // Le brouillon ne suit la valeur du parent qu'à l'initialisation et quand le
  // champ n'est ni focalisé ni modifié.
  // svelte-ignore state_referenced_locally
  let draft = $state(value)
  let focused = $state(false)
  let failed = $state(false)
  let dirty = $state(false)

  $effect(() => {
    if (!dirty) {
      draft = value
    }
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
      console.error('Commentaire non enregistré', error)
      failed = true
    }
  }

  async function validate(): Promise<void> {
    await commit()
    if (!failed) {
      textareaEl?.blur()
    }
  }

  function cancel(): void {
    draft = value
    dirty = false
    failed = false
    textareaEl?.blur()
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

  let textareaEl = $state<HTMLTextAreaElement>()
</script>

<div class="field">
  <label class="label" for="viewer-comment">Commentaire</label>
  <textarea
    id="viewer-comment"
    bind:this={textareaEl}
    bind:value={draft}
    rows="3"
    {disabled}
    placeholder={disabled ? '…' : 'Ce que l’œuvre laisse'}
    onfocus={() => (focused = true)}
    onblur={() => {
      focused = false
      void commit()
    }}
    oninput={() => {
      failed = false
      dirty = draft !== value
    }}
    {onkeydown}
  ></textarea>

  <KeyHints visible={focused || dirty || failed} {disabled} onenter={validate} onescape={cancel} />

  {#if failed}
    <button type="button" class="retry" onclick={() => void commit(true)}>
      non enregistré
    </button>
  {/if}
</div>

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

  textarea {
    width: 100%;
    min-height: calc(3 * 1.5em);
    padding: 0;
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    line-height: 1.5;
    background: none;
    border: 0;
    border-bottom: 1px solid transparent;
    outline: none;
    resize: none;
    transition: border-bottom-color var(--dur-touch) var(--ease-settle);
  }

  textarea::placeholder {
    color: var(--muted);
  }

  textarea:focus {
    border-bottom-color: rgb(58 54 48 / 30%);
  }

  textarea:disabled {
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
