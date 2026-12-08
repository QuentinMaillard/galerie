<script lang="ts">
  import Heart from './Heart.svelte'
  import type { ImageEntry } from '../../shared/types'

  let {
    image,
    favorite,
    onopen,
    onfavoritetoggle
  }: {
    image: ImageEntry
    favorite: boolean
    onopen: (trigger: HTMLElement) => void
    onfavoritetoggle: (id: string) => void
  } = $props()

  const ratio = $derived(
    image.width > 0 && image.height > 0 ? `${image.width} / ${image.height}` : undefined
  )
</script>

<div class="item">
  <button
    type="button"
    class="open"
    aria-label={`Ouvrir ${image.name}`}
    onclick={(event) => onopen(event.currentTarget)}
  >
    <img
      src={image.thumbUrl}
      alt={image.name}
      loading="lazy"
      decoding="async"
      style:aspect-ratio={ratio}
    />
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
