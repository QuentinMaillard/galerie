<script lang="ts">
  import MasonryItem from './MasonryItem.svelte'
  import type { ImageEntry, ImageMetadata } from '../../shared/types'

  let {
    images,
    metadata,
    favorites,
    selected,
    onopen,
    onfavoritetoggle,
    onselecttoggle,
    emptyLabel = 'Aucune image trouvée dans ce dossier.'
  }: {
    images: ImageEntry[]
    metadata: ReadonlyMap<string, ImageMetadata>
    favorites: ReadonlySet<string>
    selected: ReadonlySet<string>
    onopen: (index: number, trigger: HTMLElement) => void
    onfavoritetoggle: (id: string) => void
    onselecttoggle: (id: string) => void
    emptyLabel?: string
  } = $props()
</script>

<div class="masonry">
  {#each images as image, index (image.id)}
    <MasonryItem
      {image}
      metadata={metadata.get(image.id)}
      favorite={favorites.has(image.id)}
      selected={selected.has(image.id)}
      onopen={(trigger) => onopen(index, trigger)}
      {onfavoritetoggle}
      {onselecttoggle}
    />
  {/each}
</div>

{#if images.length === 0}
  <div class="state">{emptyLabel}</div>
{/if}

<style>
  /* La grille reste montée quand un filtre la vide : le défilement de la page
     n'est pas remis à zéro au retour. */
  .masonry:empty {
    display: none;
  }

  .state {
    height: auto;
    padding: 96px 32px;
  }
</style>
