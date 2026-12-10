<script lang="ts">
  import { imageRatio } from './imageRatio'
  import type { TimelineMonth } from './timeline/grouping'

  let {
    months,
    onopen,
    emptyLabel = 'Aucune image trouvée dans ce dossier.'
  }: {
    months: TimelineMonth[]
    onopen: (index: number, trigger: HTMLElement) => void
    emptyLabel?: string
  } = $props()
</script>

{#if months.length === 0}
  <div class="state">{emptyLabel}</div>
{:else}
  <div class="timeline">
    {#each months as month (month.key)}
      <section class="month">
        <h2>{month.label}</h2>
        <div class="thumbs">
          {#each month.entries as entry (entry.image.id)}
            <button
              type="button"
              class="thumb"
              data-artwork-id={entry.image.id}
              aria-label={`Ouvrir ${entry.image.name}`}
              onclick={(event) => onopen(entry.index, event.currentTarget)}
            >
              <img
                src={entry.image.thumbUrl}
                alt=""
                loading="lazy"
                decoding="async"
                style:aspect-ratio={imageRatio(entry.image)}
              />
            </button>
          {/each}
        </div>
      </section>
    {/each}
  </div>
{/if}

<style>
  .timeline {
    padding: 8px 32px 48px;
  }

  .month {
    margin-bottom: 36px;
  }

  .month h2 {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0 0 12px;
    color: var(--ink);
    font-family: var(--serif);
    font-size: 13px;
    font-variant: small-caps;
    font-weight: 400;
    letter-spacing: 0.1em;
    line-height: 1;
  }

  .month h2::after {
    content: '';
    flex: 1;
    height: 1px;
    background: rgb(139 133 123 / 45%);
  }

  .thumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
  }

  .thumb {
    width: min(calc(var(--image-width, 300px) / 2), 100%);
    padding: 0;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .thumb img {
    width: 100%;
    height: auto;
    background: var(--thumb-bg);
    transition: opacity var(--dur-touch) var(--ease-leave);
  }

  .thumb:hover img {
    opacity: 0.9;
    transition: opacity var(--dur-ui) var(--ease-settle);
  }

  .thumb:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 3px;
  }

  .state {
    padding: 48px 32px;
    color: var(--muted);
    font-size: 15px;
  }
</style>
