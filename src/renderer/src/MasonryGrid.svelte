<script lang="ts">
  import MasonryItem from './MasonryItem.svelte'
  import type { ImageEntry, ImageMetadata } from '../../shared/types'

  // La grille doit honorer une largeur d'image réelle : `column-width` seul est
  // une préférence que le navigateur étire pour remplir la fenêtre, ce qui rend
  // le curseur muet entre deux paliers. On calcule donc le nombre de colonnes,
  // puis on donne à la grille une largeur exacte (colonnes × largeur + gouttières).
  const GAP = 28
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

  const columns = $derived(Math.max(1, Math.floor((available + GAP) / (imageWidth + GAP))))
  const gridWidth = $derived(Math.min(available, columns * imageWidth + (columns - 1) * GAP))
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
