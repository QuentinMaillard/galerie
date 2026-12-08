<script lang="ts">
  import MasonryItem from './MasonryItem.svelte'
  import type { ImageEntry } from '../../shared/types'

  let {
    images,
    favorites,
    onopen,
    onfavoritetoggle
  }: {
    images: ImageEntry[]
    favorites: ReadonlySet<string>
    onopen: (index: number, trigger: HTMLElement) => void
    onfavoritetoggle: (id: string) => void
  } = $props()
</script>

{#if images.length === 0}
  <div class="state">Aucune image trouvée dans ce dossier.</div>
{:else}
  <div class="masonry">
    {#each images as image, index (image.id)}
      <MasonryItem
        {image}
        favorite={favorites.has(image.id)}
        onopen={(trigger) => onopen(index, trigger)}
        {onfavoritetoggle}
      />
    {/each}
  </div>
{/if}
