<script lang="ts">
  import type { ImageEntry } from '../../shared/types'

  let {
    image,
    onopen
  }: { image: ImageEntry; onopen: (trigger: HTMLElement) => void } = $props()

  const ratio = $derived(
    image.width > 0 && image.height > 0 ? `${image.width} / ${image.height}` : undefined
  )
</script>

<button type="button" class="item" onclick={(event) => onopen(event.currentTarget)}>
  <img
    src={image.thumbUrl}
    alt={image.name}
    loading="lazy"
    decoding="async"
    style:aspect-ratio={ratio}
  />
</button>
