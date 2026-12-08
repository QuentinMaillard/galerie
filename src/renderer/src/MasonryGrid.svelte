<script lang="ts">
  import MasonryItem from './MasonryItem.svelte'
  import type { ImageEntry } from '../../shared/types'

  let {
    images,
    onopen
  }: { images: ImageEntry[]; onopen: (index: number, trigger: HTMLElement) => void } = $props()
</script>

{#if images.length === 0}
  <div class="state">Aucune image trouvée dans ce dossier.</div>
{:else}
  <div class="masonry">
    {#each images as image, index (image.id)}
      <MasonryItem {image} onopen={(trigger) => onopen(index, trigger)} />
    {/each}
  </div>
{/if}
