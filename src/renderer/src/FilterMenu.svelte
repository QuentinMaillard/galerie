<script lang="ts">
  import type { OptionCount } from './library/counts'

  let {
    label,
    options,
    selected,
    multiple,
    showAll = false,
    allLabel = 'Tout',
    allCount,
    ontoggle,
    onclear
  }: {
    label: string
    options: readonly OptionCount[]
    selected: readonly string[]
    multiple: boolean
    showAll?: boolean
    allLabel?: string
    allCount?: number
    ontoggle: (value: string) => void
    onclear: () => void
  } = $props()

  let open = $state(false)
  // Les valeurs et compteurs sont figés à l'ouverture : pendant que le menu est
  // ouvert, le warmup ne doit pas faire s'incrémenter les nombres sous les yeux.
  let frozenOptions = $state<readonly OptionCount[] | null>(null)
  let root: HTMLDivElement
  let trigger: HTMLButtonElement

  const selectedSet = $derived(new Set(selected))
  const displayOptions = $derived(open && frozenOptions ? frozenOptions : options)

  function toggle(): void {
    if (open) {
      close()
    } else {
      frozenOptions = options
      open = true
    }
  }

  function close(refocus = false): void {
    open = false
    frozenOptions = null
    if (refocus) {
      trigger?.focus()
    }
  }

  function handlePointer(event: PointerEvent): void {
    if (open && root && !root.contains(event.target as Node)) {
      close()
    }
  }

  function handleKey(event: KeyboardEvent): void {
    if (open && event.key === 'Escape') {
      event.preventDefault()
      close(true)
    }
  }

  function choose(value: string): void {
    ontoggle(value)
    // Un filtre à valeur unique se referme une fois le choix fait ; une liste
    // multiple reste ouverte pour enchaîner les valeurs.
    if (!multiple) {
      close(true)
    }
  }
</script>

<svelte:window onpointerdown={handlePointer} onkeydown={handleKey} />

<div class="menu" bind:this={root}>
  <button
    bind:this={trigger}
    type="button"
    class="trigger"
    class:active={selected.length > 0}
    aria-haspopup="true"
    aria-expanded={open}
    onclick={toggle}
  >
    {label}{selected.length > 0 ? ` · ${selected.length}` : ''}
  </button>

  {#if open}
    <div class="panel" role="group" aria-label={label}>
      {#if displayOptions.length === 0 && !showAll}
        <p class="empty">Aucune valeur</p>
      {:else}
        <ul>
          {#if showAll}
            <li>
              <button
                type="button"
                class:selected={selected.length === 0}
                aria-pressed={selected.length === 0}
                onclick={() => {
                  onclear()
                  close(true)
                }}
              >
                <span class="value">{allLabel}</span>
                {#if allCount !== undefined}
                  <span class="count">{allCount}</span>
                {/if}
              </button>
            </li>
          {/if}
          {#each displayOptions as option (option.value)}
            <li>
              <button
                type="button"
                class:selected={selectedSet.has(option.value)}
                aria-pressed={selectedSet.has(option.value)}
                onclick={() => choose(option.value)}
              >
                <span
                  class="value"
                  style:padding-left={`${(option.depth ?? 0) * 12}px`}
                  >{option.label ?? option.value}</span
                >
                <span class="count">{option.count}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/if}
      {#if selected.length > 0 && !showAll}
        <button
          type="button"
          class="clear"
          onclick={() => {
            onclear()
            close(true)
          }}
        >
          Effacer
        </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .menu {
    position: relative;
  }

  .trigger {
    padding: 2px 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 0;
    border-bottom: 1px solid transparent;
    cursor: pointer;
    transition:
      color var(--dur-touch) var(--ease-settle),
      border-bottom-color var(--dur-touch) var(--ease-settle);
  }

  .trigger:hover,
  .trigger.active,
  .trigger[aria-expanded='true'] {
    color: var(--ink);
    border-bottom-color: rgb(139 133 123 / 40%);
  }

  .trigger:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .panel {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 4;
    min-width: 190px;
    max-height: 320px;
    padding: 6px 0;
    overflow-y: auto;
    background: var(--paper);
    border: 1px solid rgb(58 54 48 / 12%);
    box-shadow: 0 6px 20px rgb(58 54 48 / 8%);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li button {
    display: flex;
    width: 100%;
    gap: 18px;
    align-items: baseline;
    justify-content: space-between;
    padding: 5px 12px;
    color: var(--ink);
    font-family: inherit;
    font-size: 12px;
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
    transition: background-color var(--dur-touch) var(--ease-settle);
  }

  li button:hover,
  li button:focus-visible {
    background: rgb(58 54 48 / 5%);
    outline: none;
  }

  li button.selected {
    font-weight: 500;
  }

  li button.selected .value::before {
    content: '· ';
    color: var(--muted);
  }

  .count {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .empty {
    margin: 0;
    padding: 5px 12px;
    color: var(--muted);
    font-size: 12px;
  }

  .clear {
    margin-top: 4px;
    padding: 6px 12px 4px;
    color: var(--muted);
    font-family: inherit;
    font-size: 11px;
    background: none;
    border: 0;
    border-top: 1px solid rgb(58 54 48 / 8%);
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .clear:hover,
  .clear:focus-visible {
    color: var(--ink);
    outline: none;
  }
</style>
