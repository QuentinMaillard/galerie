<script lang="ts">
  import KeyHints from './KeyHints.svelte'
  import { EditableDraft } from './editableDraft.svelte'

  let {
    value,
    disabled = false,
    oncommit
  }: {
    value: string
    disabled?: boolean
    oncommit: (value: string) => Promise<void>
  } = $props()

  let textareaEl = $state<HTMLTextAreaElement>()

  const editable = new EditableDraft({
    value: () => value,
    disabled: () => disabled,
    oncommit: (next) => oncommit(next),
    blur: () => textareaEl?.blur(),
    errorLabel: 'Commentaire non enregistré'
  })

  // Le brouillon ne suit la valeur du parent que tant que rien n'a été saisi.
  $effect(() => {
    editable.sync()
  })
</script>

<div class="field">
  <label class="label" for="viewer-comment">Commentaire</label>
  <textarea
    id="viewer-comment"
    bind:this={textareaEl}
    bind:value={editable.draft}
    rows="3"
    {disabled}
    placeholder={disabled ? '…' : 'Ce que l’œuvre laisse'}
    onfocus={() => (editable.focused = true)}
    onblur={() => {
      editable.focused = false
      void editable.commit()
    }}
    oninput={editable.touch}
    onkeydown={editable.onkeydown}
  ></textarea>

  <KeyHints
    visible={editable.hintsVisible}
    {disabled}
    onenter={editable.validate}
    onescape={editable.cancel}
  />

  {#if editable.failed}
    <button type="button" class="retry" onclick={() => void editable.commit(true)}>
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
