<script lang="ts">
  import MasonryItem from './MasonryItem.svelte'
  import type { ImageEntry } from '../../shared/types'

  let { images }: { images: ImageEntry[] } = $props()
</script>

{#if images.length === 0}
  <div class="state">Aucune image trouvée dans ce dossier.</div>
{:else}
  <div class="masonry">
    {#each images as image (image.id)}
      <MasonryItem {image} />
    {/each}
  </div>
{/if}
