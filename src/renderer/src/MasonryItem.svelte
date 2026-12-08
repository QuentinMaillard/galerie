<script lang="ts">
  import type { ImageEntry } from '../../shared/types'

  let { image }: { image: ImageEntry } = $props()

  const ratio = $derived(
    image.width > 0 && image.height > 0 ? `${image.width} / ${image.height}` : undefined
  )
</script>

<div class="item">
  <img
    src={image.thumbUrl}
    alt={image.name}
    loading="lazy"
    decoding="async"
    style:aspect-ratio={ratio}
  />
</div>
