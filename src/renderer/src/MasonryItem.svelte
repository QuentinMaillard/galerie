<script lang="ts">
  import Heart from './Heart.svelte'
  import { imageRatio } from './imageRatio'
  import { buildHoverCaption } from './grid/caption'
  import type { ImageEntry, ImageMetadata } from '../../shared/types'

  let {
    image,
    metadata,
    favorite,
    onopen,
    onfavoritetoggle
  }: {
    image: ImageEntry
    metadata?: ImageMetadata
    favorite: boolean
    onopen: (trigger: HTMLElement) => void
    onfavoritetoggle: (id: string) => void
  } = $props()

  const ratio = $derived(imageRatio(image))
  const caption = $derived(buildHoverCaption(image, metadata))
</script>

<div class="item">
  <button
    type="button"
    class="open"
    data-artwork-id={image.id}
    aria-label={`Ouvrir ${caption.title}${caption.details ? `, ${caption.details}` : ''}`}
    onclick={(event) => onopen(event.currentTarget)}
  >
    <img
      src={image.thumbUrl}
      alt={image.name}
      loading="lazy"
      decoding="async"
      style:aspect-ratio={ratio}
    />
    <span class="caption" aria-hidden="true">
      <span class="caption-title">{caption.title}</span>
      {#if caption.details}
        <span class="caption-details">{caption.details}</span>
      {/if}
    </span>
  </button>

  <button
    type="button"
    class="heart"
    class:favorite
    aria-pressed={favorite}
    aria-label={favorite
      ? `Retirer ${image.name} des favoris`
      : `Ajouter ${image.name} aux favoris`}
    onclick={() => onfavoritetoggle(image.id)}
  >
    <Heart size={14} filled={favorite} />
  </button>
</div>
