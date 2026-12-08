<script lang="ts">
  import type { ImageEntry, ImageMetadata } from '../../shared/types'
  import { tick } from 'svelte'
  import Heart from './Heart.svelte'
  import { moveIndex } from './viewer/navigation'
  import { viewerIntent } from './viewer/shortcuts'
  import { clampTranslation, maxOffset, nextScale } from './viewer/zoom'
  import { formatAddedAt } from './viewer/format'
  import { loadCurrentMetadata } from './viewer/metadataLoader'

  let {
    images,
    index,
    favorites,
    onclose,
    onfavoritetoggle,
    onfavoriteread
  }: {
    images: ImageEntry[]
    index: number
    favorites: ReadonlySet<string>
    onclose: () => void
    onfavoritetoggle: (id: string) => void
    onfavoriteread: (id: string, favorite: boolean) => void
  } = $props()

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
  let panelOpen = $state(false)
  // Les métadonnées sont lues à la demande, à l'ouverture du panneau : ni le
  // scan ni le premier rendu ne paient exiftool pour toute la collection.
  // L'identifiant est conservé avec la donnée : une réponse périmée ne peut pas
  // se faire passer pour celle de l'œuvre affichée.
  let metadata = $state<{ id: string; data: ImageMetadata } | null>(null)
  let metadataStatus = $state<'idle' | 'loading' | 'loaded' | 'failed'>('idle')
  let metadataRequest = 0
  // Compteur de battement : chaque bascule relance l'animation d'opacité.
  let beat = $state(0)
  // Une lecture de métadonnées commencée avant une bascule porte un favori
  // périmé : on la laisse renseigner les champs, pas écraser le cœur.
  const toggles = new Map<string, number>()

  let stageEl: HTMLDivElement | undefined = $state()
  let viewerEl: HTMLDivElement | undefined = $state()
  let artworkEl: HTMLImageElement | undefined = $state()
  let panelInnerEl: HTMLElement | undefined = $state()
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let dragStart = { x: 0, y: 0 }
  let dragOrigin = { x: 0, y: 0 }

  const image = $derived(images[current])
  // Le favori suit l'œuvre affichée, pas l'œuvre d'entrée : on navigue à
  // l'intérieur de la visionneuse sans remonter l'index à App.
  const favorite = $derived(image !== undefined && favorites.has(image.id))
  const imageMetadata = $derived(metadata?.id === image?.id ? metadata.data : null)
  const displayTitle = $derived(imageMetadata?.title || image?.name || '')
  // Pendant la lecture, le titre ne doit pas passer pour le repli définitif du
  // nom de fichier.
  const headingText = $derived(
    metadataStatus === 'loading' && !imageMetadata ? '…' : displayTitle
  )

  function fieldValue(value: string): string {
    return metadataStatus === 'loading' ? '…' : value || '—'
  }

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
    // Toute lecture en vol devient périmée dès qu'on change d'œuvre, panneau
    // ouvert ou non : sa réponse ne doit jamais s'appliquer à la suivante.
    metadataRequest++
    metadata = null
    metadataStatus = 'idle'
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

  async function loadMetadata(id: string): Promise<void> {
    const request = ++metadataRequest
    const togglesAtStart = toggles.get(id) ?? 0
    metadataStatus = 'loading'
    metadata = null
    try {
      const result = await loadCurrentMetadata(
        window.api.readMetadata,
        id,
        () => request !== metadataRequest
      )
      if (result === null) {
        return
      }
      metadata = { id, data: result }
      metadataStatus = 'loaded'
      // Le fichier gagne sur le cache de démarrage : le cœur visible se
      // rafraîchit dès que l'étiquette réelle est connue. Sauf si une bascule
      // a eu lieu entre-temps : sa réponse serait périmée.
      if ((toggles.get(id) ?? 0) === togglesAtStart) {
        onfavoriteread(id, result.favorite)
      }
    } catch (error) {
      if (request !== metadataRequest) {
        return
      }
      metadataStatus = 'failed'
      console.error(`Métadonnées illisibles : ${id}`, error)
    }
  }

  function closePanel(): void {
    panelOpen = false
    wake()
    // Le panneau disparaît : le clavier revient à l'œuvre.
    viewerEl?.focus()
  }

  function noteToggle(id: string): void {
    toggles.set(id, (toggles.get(id) ?? 0) + 1)
    onfavoritetoggle(id)
  }

  function toggleFavorite(): void {
    if (!image) {
      return
    }
    noteToggle(image.id)
    beat++
    wake()
  }

  // Ouvrir le tiroir rétrécit la scène : les bornes du zoom changent, et
  // `transitionend` les corrige une fois la largeur posée. Le focus entre
  // dans le contenu défilant pour qu'un texte long se parcoure au clavier.
  async function toggleInfo(): Promise<void> {
    panelOpen = !panelOpen
    wake()
    if (!panelOpen) {
      viewerEl?.focus()
      return
    }
    await tick()
    panelInnerEl?.focus()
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
    // réactiveraient le bouton de la grille resté focalisé dessous. La
    // restitution à la fermeture appartient à App, seul détenteur du déclencheur.
    viewerEl?.focus()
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
    const id = image?.id
    if (!panelOpen || !id) {
      return
    }
    // L'état visuel bascule tout de suite : le débounce ne retarde que la
    // lecture, jamais le passage en `…`.
    metadata = null
    metadataStatus = 'loading'
    // Naviguer panneau ouvert ne doit pas empiler une lecture par image
    // traversée : seule l'œuvre sur laquelle on s'arrête est lue.
    const timer = setTimeout(() => void loadMetadata(id), 80)
    return () => clearTimeout(timer)
  })

  $effect(() => {
    // La grille reste montée sous la visionneuse ; on gèle son défilement pour
    // la retrouver intacte à la sortie.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeydown(event: KeyboardEvent): void {
      const intent = viewerIntent(event.key, panelOpen)
      if (!intent) {
        return
      }
      event.preventDefault()
      if (intent === 'close-panel') {
        closePanel()
      } else if (intent === 'close') {
        onclose()
      } else if (intent === 'toggle-info') {
        void toggleInfo()
      } else if (intent === 'toggle-favorite') {
        toggleFavorite()
      } else {
        move(intent === 'previous' ? -1 : 1)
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
  class:panel-open={panelOpen}
  role="dialog"
  aria-modal="true"
  aria-label="Œuvre en plein écran"
  tabindex="-1"
>
  {#if image}
    <div
      bind:this={stageEl}
      class="stage"
      class:zoomed={scale > 1}
      class:dragging
      role="presentation"
      style:transform={`translate(${offsetX}px, ${offsetY}px) scale(${scale})`}
      onwheel={onWheel}
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={stopDragging}
      onpointercancel={stopDragging}
      ondblclick={toggleFavorite}
    >
      <img class="placeholder" src={image.thumbUrl} alt="" aria-hidden="true" draggable="false" />
      <img
        bind:this={artworkEl}
        class="artwork"
        class:loaded
        src={image.fullUrl}
        alt={failed ? `Œuvre illisible : ${displayTitle}` : displayTitle}
        draggable="false"
        onload={() => (loaded = true)}
        onerror={() => {
          failed = true
          console.error(`Œuvre illisible : ${image.fullUrl}`)
        }}
      />
    </div>

    <aside
      class="panel"
      class:open={panelOpen}
      inert={!panelOpen}
      onpointermove={wake}
      ontransitionend={(event) => {
        if (event.propertyName === 'width') {
          clampOffset()
        }
      }}
    >
      <div
        bind:this={panelInnerEl}
        class="panel-inner"
        role="region"
        aria-label="Informations de l'œuvre"
        tabindex="-1"
      >
        <h2 class="title" class:fallback={!imageMetadata?.title}>
          {headingText}
        </h2>

        {#if metadataStatus === 'failed'}
          <p class="notice" role="status">Métadonnées illisibles.</p>
        {/if}

        <div class="field">
          <span class="label">Artiste</span>
          <p class="value" class:empty={metadataStatus !== 'loading' && !imageMetadata?.artist}>
            {fieldValue(imageMetadata?.artist ?? '')}
          </p>
        </div>

        <div class="field">
          <span class="label">Genre</span>
          <p class="value" class:empty={metadataStatus !== 'loading' && !imageMetadata?.genre}>
            {fieldValue(imageMetadata?.genre ?? '')}
          </p>
        </div>

        <div class="field">
          <span class="label">Tags</span>
          {#if metadataStatus === 'loading'}
            <p class="value empty">…</p>
          {:else if imageMetadata && imageMetadata.tags.length > 0}
            <ul class="tags">
              {#each imageMetadata.tags as tag (tag)}
                <li>{tag}</li>
              {/each}
            </ul>
          {:else}
            <p class="value empty">—</p>
          {/if}
        </div>

        <div class="field">
          <span class="label">Coup de cœur</span>
          {#if metadataStatus === 'loading'}
            <p class="value empty">…</p>
          {:else}
            <button
              type="button"
              class="favorite-toggle"
              class:favorite
              aria-pressed={favorite}
              aria-label={favorite
                ? 'Retirer cette œuvre des favoris'
                : 'Ajouter cette œuvre aux favoris'}
              onclick={toggleFavorite}
            >
              <Heart size={16} filled={favorite} />
            </button>
          {/if}
        </div>

        <div class="field">
          <span class="label">Date d'ajout</span>
          <p class="value">{formatAddedAt(image.addedAt)}</p>
        </div>
      </div>
    </aside>
  {/if}

  {#if beat > 0}
    {#key beat}
      <div class="favorite-flash" onanimationend={() => (beat = 0)}>
        <Heart size={22} filled={favorite} />
      </div>
    {/key}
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
    /* La grille reste montée dessous, avec ses cœurs en z-index local : la
       visionneuse doit former un plan supérieur, sinon un cœur favori reste
       peint par-dessus l'œuvre. */
    z-index: 5;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: var(--paper);
    user-select: none;
    outline: none;
  }

  .viewer.idle .stage {
    cursor: none;
  }

  .stage {
    position: relative;
    flex: 1 1 auto;
    width: auto;
    min-width: 0;
    height: 100%;
    transform-origin: center center;
    touch-action: none;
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

  /* Le tiroir rétrécit la scène au lieu de la recouvrir : l'œuvre reste
     entière et se recentre pendant que la largeur s'anime. */
  .panel {
    flex: none;
    width: 0;
    height: 100%;
    overflow: hidden;
    background: var(--paper);
    outline: none;
    transition: width 260ms ease;
  }

  .panel.open {
    width: min(340px, 100vw);
    box-shadow: inset 1px 0 0 rgb(58 54 48 / 14%);
  }

  .panel-inner {
    display: flex;
    width: min(340px, 100vw);
    height: 100%;
    flex-direction: column;
    gap: 14px;
    padding: 64px 28px 32px;
    overflow-y: auto;
    overflow-x: hidden;
    /* Focus programmatique à l'ouverture : le panneau est déjà visible, un
       cadre autour de tout son contenu serait du bruit. */
    outline: none;
    opacity: 0;
    transition: opacity 180ms ease;
  }

  .panel.open .panel-inner {
    opacity: 1;
    transition-delay: 80ms;
  }

  .title {
    margin: 0;
    font-family: var(--serif);
    font-size: 23px;
    font-weight: 400;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }

  .title.fallback {
    color: var(--muted);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .label {
    color: var(--muted);
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .value {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .value.empty {
    color: var(--muted);
  }

  .notice {
    margin: 4px 0 0;
    color: var(--muted);
    font-size: 12px;
  }

  .favorite-toggle {
    display: inline-flex;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    padding: 0;
    color: rgb(58 54 48 / 40%);
    background: none;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    transition: color 180ms ease;
  }

  .favorite-toggle.favorite {
    color: rgb(58 54 48 / 35%);
  }

  .favorite-toggle:hover {
    color: var(--ink);
  }

  .favorite-toggle:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 1px;
  }

  /* Retour bref et discret de la bascule : un battement d'opacité, jamais
     d'échelle ni de rebond. */
  .favorite-flash {
    position: absolute;
    right: 24px;
    bottom: 20px;
    z-index: 4;
    color: var(--ink);
    pointer-events: none;
    animation: favorite-beat 640ms ease both;
  }

  @keyframes favorite-beat {
    0%,
    100% {
      opacity: 0;
    }
    30% {
      opacity: 0.65;
    }
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tags li {
    padding: 2px 9px;
    font-size: 12px;
    border: 1px solid rgb(58 54 48 / 18%);
    border-radius: 999px;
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
    transition: left 260ms ease;
  }

  .viewer.panel-open .nav {
    left: calc((100% - min(340px, 100vw)) / 2);
  }
</style>
