<script lang="ts">
  import type { ImageEntry } from '../../shared/types'
  import { moveIndex } from './viewer/navigation'
  import { clampTranslation, nextScale } from './viewer/zoom'

  let {
    images,
    index,
    onclose
  }: { images: ImageEntry[]; index: number; onclose: () => void } = $props()

  const CURSOR_IDLE_MS = 2000

  // L'index d'entrée n'est lu qu'au montage : la visionneuse est une session,
  // refermée puis remontée à chaque ouverture.
  // svelte-ignore state_referenced_locally
  let current = $state(index)
  let scale = $state(1)
  let offsetX = $state(0)
  let offsetY = $state(0)
  let dragging = $state(false)
  let cursorHidden = $state(false)
  let loaded = $state(false)

  let stageEl: HTMLDivElement | undefined = $state()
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
  // contenue dans la scène : sert à borner le glissement.
  function contentSize(): { width: number; height: number } {
    if (!stageEl) {
      return { width: 0, height: 0 }
    }
    const stageWidth = stageEl.offsetWidth
    const stageHeight = stageEl.offsetHeight
    if (!image || image.width <= 0 || image.height <= 0) {
      return { width: stageWidth, height: stageHeight }
    }
    const fit = Math.min(stageWidth / image.width, stageHeight / image.height)
    return { width: image.width * fit, height: image.height * fit }
  }

  function clampOffset(): void {
    const content = contentSize()
    const clamped = clampTranslation(offsetX, offsetY, scale, content.width, content.height)
    offsetX = clamped.x
    offsetY = clamped.y
  }

  function onWheel(event: WheelEvent): void {
    wakeCursor()
    event.preventDefault()
    scale = nextScale(scale, event.deltaY)
    clampOffset()
  }

  function onPointerDown(event: PointerEvent): void {
    wakeCursor()
    if (scale === 1) {
      return
    }
    dragging = true
    dragStart = { x: event.clientX, y: event.clientY }
    dragOrigin = { x: offsetX, y: offsetY }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent): void {
    wakeCursor()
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

  function wakeCursor(): void {
    cursorHidden = false
    clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      cursorHidden = true
    }, CURSOR_IDLE_MS)
  }

  $effect(() => {
    wakeCursor()
    return () => clearTimeout(idleTimer)
  })

  $effect(() => {
    // Une image déjà en cache peut être complète avant l'attachement de onload.
    if (artworkEl?.complete && artworkEl.naturalWidth > 0) {
      loaded = true
    }
  })

  $effect(() => {
    // Précharge les voisines : la flèche doit être instantanée.
    for (const neighbour of [images[current - 1], images[current + 1]]) {
      if (neighbour) {
        const preload = new Image()
        preload.src = neighbour.fullUrl
      }
    }
  })

  $effect(() => {
    // La grille reste montée sous la visionneuse ; on gèle son défilement pour
    // la retrouver intacte à la sortie.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeydown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        onclose()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        move(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        move(1)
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
  class="viewer"
  class:cursor-hidden={cursorHidden}
  role="presentation"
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
        alt={image.name}
        draggable="false"
        onload={() => (loaded = true)}
      />
    </div>
  {/if}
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
  }

  .viewer.cursor-hidden,
  .viewer.cursor-hidden .stage {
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
</style>
