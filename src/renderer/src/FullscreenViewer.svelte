<script lang="ts">
  import type { ImageEntry } from '../../shared/types'
  import { moveIndex } from './viewer/navigation'
  import { actionForKey } from './viewer/shortcuts'
  import { clampTranslation, maxOffset, nextScale } from './viewer/zoom'

  let {
    images,
    index,
    onclose
  }: { images: ImageEntry[]; index: number; onclose: () => void } = $props()

  const IDLE_DELAY_MS = 700

  // L'index d'entrée n'est lu qu'au montage : la visionneuse est une session,
  // refermée puis remontée à chaque ouverture.
  // svelte-ignore state_referenced_locally
  let current = $state(index)
  let scale = $state(1)
  let offsetX = $state(0)
  let offsetY = $state(0)
  let dragging = $state(false)
  let idle = $state(false)
  let loaded = $state(false)
  let failed = $state(false)

  let stageEl: HTMLDivElement | undefined = $state()
  let viewerEl: HTMLDivElement | undefined = $state()
  let artworkEl: HTMLImageElement | undefined = $state()
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let dragStart = { x: 0, y: 0 }
  let dragOrigin = { x: 0, y: 0 }

  const image = $derived(images[current])

  function resetView(): void {
    scale = 1
    offsetX = 0
    offsetY = 0
    dragging = false
    loaded = false
    failed = false
  }

  function move(delta: number): void {
    const next = moveIndex(current, delta, images.length)
    if (next === current) {
      return
    }
    current = next
    resetView()
  }

  // Dimensions réellement occupées par l'œuvre dans la fenêtre, une fois
  // contenue dans la scène : sert à borner le glissement. On mesure l'image
  // telle qu'elle est affichée (orientation EXIF comprise), pas les métadonnées
  // du fichier.
  function contentSize(): { width: number; height: number } {
    if (!stageEl) {
      return { width: 0, height: 0 }
    }
    const stageWidth = stageEl.offsetWidth
    const stageHeight = stageEl.offsetHeight
    const width = artworkEl?.naturalWidth ?? 0
    const height = artworkEl?.naturalHeight ?? 0
    if (width <= 0 || height <= 0) {
      return { width: stageWidth, height: stageHeight }
    }
    const fit = Math.min(stageWidth / width, stageHeight / height)
    return { width: width * fit, height: height * fit }
  }

  function clampOffset(): void {
    if (!stageEl) {
      return
    }
    const content = contentSize()
    const clamped = clampTranslation(
      offsetX,
      offsetY,
      maxOffset(content.width, stageEl.offsetWidth, scale),
      maxOffset(content.height, stageEl.offsetHeight, scale)
    )
    offsetX = clamped.x
    offsetY = clamped.y
  }

  function onWheel(event: WheelEvent): void {
    wake()
    if (event.deltaY === 0) {
      return
    }
    event.preventDefault()
    scale = nextScale(scale, event.deltaY)
    clampOffset()
  }

  function onPointerDown(event: PointerEvent): void {
    wake()
    if (event.button !== 0 || !event.isPrimary) {
      return
    }
    if (scale === 1) {
      return
    }
    dragging = true
    dragStart = { x: event.clientX, y: event.clientY }
    dragOrigin = { x: offsetX, y: offsetY }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent): void {
    wake()
    if (!dragging) {
      return
    }
    offsetX = dragOrigin.x + (event.clientX - dragStart.x)
    offsetY = dragOrigin.y + (event.clientY - dragStart.y)
    clampOffset()
  }

  function stopDragging(): void {
    dragging = false
  }

  // Curseur et commandes s'effacent ensemble : en contemplation, l'interface
  // ne doit pas exister.
  function wake(): void {
    idle = false
    clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      idle = true
    }, IDLE_DELAY_MS)
  }

  $effect(() => {
    wake()
    return () => clearTimeout(idleTimer)
  })

  $effect(() => {
    // Le focus entre dans la visionneuse : sans cela, Espace ou Entrée
    // réactiveraient le bouton de la grille resté focalisé dessous.
    const previous = document.activeElement
    viewerEl?.focus()
    return () => {
      if (previous instanceof HTMLElement) {
        previous.focus()
      }
    }
  })

  $effect(() => {
    // Une image déjà en cache peut être complète avant l'attachement de onload.
    if (artworkEl?.complete && artworkEl.naturalWidth > 0) {
      loaded = true
    }
  })

  $effect(() => {
    // Précharge les voisines : la flèche doit être instantanée. Les requêtes
    // sont relâchées quand on change d'image, sinon une navigation rapide
    // empile des décodages inutiles.
    const preloads = [images[current - 1], images[current + 1]]
      .filter((neighbour) => neighbour !== undefined)
      .map((neighbour) => {
        const preload = new Image()
        preload.src = neighbour.fullUrl
        return preload
      })

    return () => {
      for (const preload of preloads) {
        preload.src = ''
      }
    }
  })

  $effect(() => {
    // La grille reste montée sous la visionneuse ; on gèle son défilement pour
    // la retrouver intacte à la sortie.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeydown(event: KeyboardEvent): void {
      const action = actionForKey(event.key)
      if (!action) {
        return
      }
      event.preventDefault()
      if (action === 'close') {
        onclose()
      } else {
        move(action === 'previous' ? -1 : 1)
      }
    }

    window.addEventListener('keydown', onKeydown)
    return () => {
      window.removeEventListener('keydown', onKeydown)
      document.body.style.overflow = previousOverflow
    }
  })
</script>

<div
  bind:this={viewerEl}
  class="viewer"
  class:idle
  role="dialog"
  aria-modal="true"
  aria-label="Œuvre en plein écran"
  tabindex="-1"
  onwheel={onWheel}
  onpointerdown={onPointerDown}
  onpointermove={onPointerMove}
  onpointerup={stopDragging}
  onpointercancel={stopDragging}
>
  {#if image}
    <div
      bind:this={stageEl}
      class="stage"
      class:zoomed={scale > 1}
      class:dragging
      style:transform={`translate(${offsetX}px, ${offsetY}px) scale(${scale})`}
    >
      <img class="placeholder" src={image.thumbUrl} alt="" aria-hidden="true" draggable="false" />
      <img
        bind:this={artworkEl}
        class="artwork"
        class:loaded
        src={image.fullUrl}
        alt={failed ? `Œuvre illisible : ${image.name}` : image.name}
        draggable="false"
        onload={() => (loaded = true)}
        onerror={() => {
          failed = true
          console.error(`Œuvre illisible : ${image.fullUrl}`)
        }}
      />
    </div>
  {/if}

  <div
    class="controls"
    role="presentation"
    onpointerdown={(event) => {
      event.stopPropagation()
      wake()
    }}
    onwheel={(event) => event.stopPropagation()}
  >
    <button
      class="control close"
      type="button"
      aria-label="Quitter le plein écran"
      onclick={onclose}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>

    <div class="nav">
      <button
        class="control"
        type="button"
        aria-label="Œuvre précédente"
        disabled={current === 0}
        onclick={() => move(-1)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <button
        class="control"
        type="button"
        aria-label="Œuvre suivante"
        disabled={current === images.length - 1}
        onclick={() => move(1)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  </div>
</div>

<style>
  .viewer {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: var(--paper);
    user-select: none;
    touch-action: none;
    outline: none;
  }

  .viewer.idle,
  .viewer.idle .stage {
    cursor: none;
  }

  .stage {
    position: relative;
    flex: none;
    width: 100vw;
    height: 100vh;
    transform-origin: center center;
    will-change: transform;
  }

  .stage.zoomed {
    cursor: grab;
  }

  .stage.zoomed.dragging {
    cursor: grabbing;
  }

  .artwork {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    opacity: 0;
  }

  .artwork.loaded {
    opacity: 1;
  }

  .placeholder {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
  }

  /* L'interface s'efface lentement, mais revient vite : la disparition est une
     récompense, l'apparition doit être immédiate. */
  .controls {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    opacity: 1;
    visibility: visible;
    transition:
      opacity 300ms ease,
      visibility 0s linear 0s;
  }

  .viewer.idle .controls {
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 700ms ease,
      visibility 0s linear 700ms;
  }

  /* Un disque de papier translucide : le glyphe reste lisible sur une toile
     sombre sans jamais peser plus qu'une tache claire. */
  .control {
    display: inline-flex;
    width: 46px;
    height: 46px;
    align-items: center;
    justify-content: center;
    padding: 0;
    color: inherit;
    background: var(--paper);
    border: 0;
    border-radius: 50%;
    opacity: 0.82;
    pointer-events: auto;
    cursor: pointer;
    transition: opacity 200ms ease;
  }

  .control:hover {
    opacity: 1;
  }

  .control:disabled {
    opacity: 0.28;
    cursor: default;
  }

  .control:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .control svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.25;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .close {
    position: absolute;
    top: 12px;
    right: 14px;
  }

  .nav {
    position: absolute;
    bottom: 12px;
    left: 50%;
    display: flex;
    gap: 18px;
    transform: translateX(-50%);
  }
</style>
