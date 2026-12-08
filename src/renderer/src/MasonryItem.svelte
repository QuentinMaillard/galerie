<script lang="ts">
  import type { ImageEntry } from '../../shared/types'

  let { image, onopen }: { image: ImageEntry; onopen: () => void } = $props()

  const ratio = $derived(
    image.width > 0 && image.height > 0 ? `${image.width} / ${image.height}` : undefined
  )
</script>

<button type="button" class="item" onclick={onopen}>
  <img
    src={image.thumbUrl}
    alt={image.name}
    loading="lazy"
    decoding="async"
    style:aspect-ratio={ratio}
  />
</button>
