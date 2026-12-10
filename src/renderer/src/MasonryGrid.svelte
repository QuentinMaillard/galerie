<script lang="ts">
  import MasonryItem from './MasonryItem.svelte'
  import type { ImageEntry, ImageMetadata } from '../../shared/types'
  import { gridLayout } from './library/gridLayout'

  // La grille doit honorer une largeur d'image réelle : le calcul des colonnes
  // et de la largeur exacte vit dans `library/gridLayout.ts`, avec ses tests.
  const FRAME_PADDING = 32

  let {
    images,
    metadata,
    favorites,
    selected,
    imageWidth,
    onopen,
    onfavoritetoggle,
    onselecttoggle,
    emptyLabel = 'Aucune image trouvée dans ce dossier.'
  }: {
    images: ImageEntry[]
    metadata: ReadonlyMap<string, ImageMetadata>
    favorites: ReadonlySet<string>
    selected: ReadonlySet<string>
    imageWidth: number
    onopen: (index: number, trigger: HTMLElement) => void
    onfavoritetoggle: (id: string) => void
    onselecttoggle: (id: string) => void
    emptyLabel?: string
  } = $props()

  let frame = $state<HTMLElement>()
  // Largeur utile mesurée sans les marges du cadre : le calcul reste juste quel
  // que soit l'écran, y compris avec une barre de défilement.
  let available = $state(
    typeof window === 'undefined' ? 0 : Math.max(0, window.innerWidth - FRAME_PADDING * 2)
  )

  $effect(() => {
    if (!frame) {
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      available = entry.contentRect.width
    })
    observer.observe(frame)
    return () => observer.disconnect()
  })

  const layout = $derived(gridLayout(available, imageWidth))
  const columns = $derived(layout.columns)
  const gridWidth = $derived(layout.width)
</script>

<div class="frame" bind:this={frame}>
  <div class="masonry" style:column-count={columns} style:width={`${gridWidth}px`}>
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
</div>

{#if images.length === 0}
  <div class="state">{emptyLabel}</div>
{/if}

<style>
  .frame {
    padding: 32px;
  }

  .masonry {
    margin: 0 auto;
  }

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
