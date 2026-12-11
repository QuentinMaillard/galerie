<script lang="ts">
  import type {
    ImageEntry,
    ImageMetadata,
    MetadataChanges,
    MetadataWriteResult,
    Vocabulary
  } from '../../shared/types'
  import { tick, untrack } from 'svelte'
  import { resolveCurrentIndex } from './viewer/currentIndex'
  import Heart from './Heart.svelte'
  import TextField from './editing/TextField.svelte'
  import CommentField from './editing/CommentField.svelte'
  import TagEditor from './editing/TagEditor.svelte'
  import MultiSelect from './editing/MultiSelect.svelte'
  import type { FieldSuggestion } from './editing/suggestion'
  import { parentFolder } from './library/folders'
  import {
    folderSuggestion,
    yearSuggestion
  } from './library/folderSuggestions'
  import { normalizeText } from './library/normalize'
  import { MOVEMENT_OPTIONS, TYPE_OPTIONS, mergeOptions } from './editing/artOptions'
  import { visibleFields } from '../../shared/fields'
  import { BASE_SLUGS, labelError, slugify, splitKeyword } from '../../shared/fields'
  import type { CustomField, FieldSchema } from '../../shared/fields'
  import { moveIndex } from './viewer/navigation'
  import { viewerIntent } from './viewer/shortcuts'
  import { clampTranslation, maxOffset, nextScale } from './viewer/zoom'
  import { formatAddedAt, formatAddedPeriod } from './viewer/format'
  import { loadCurrentMetadata } from './viewer/metadataLoader'
  import { edgeUnderPointer } from './viewer/edges'
  import type { NavigationEdge } from './viewer/edges'
  import { pageTurnGeometry, shouldAnimatePageTurn } from './viewer/pageTurn'
  import type { PageDirection } from './viewer/pageTurn'
  import {
    SLIDE_FADE_MS,
    slideDurationMs,
    wrapSlideIndex
  } from './viewer/slideshow'
  import {
    clearSwipeAccumulation,
    interpretSwipe,
    normalizeWheelDelta,
    resetSwipeState,
    wheelAxis
  } from './viewer/swipe'
  import type { Rect } from './viewer/transition'
  import { displayedRectOf } from './viewer/transition'
  import {
    DUR_MOVE_MS,
    DUR_SLEEP_MS,
    EASE_SETTLE,
    motionDuration,
    prefersReducedMotion
  } from './motion'

  let {
    vaultPath,
    images,
    index,
    favorites,
    catalog,
    fieldSchema,
    showAddedPeriod,
    slideSeconds,
    folderFilter = null,
    dismissedSuggestions,
    transitioning = false,
    exiting = false,
    onclose,
    onfavoritetoggle,
    onfavoriteread,
    onidentitychange,
    oncurrentchange,
    onsuggestiondismiss
  }: {
    vaultPath: string
    images: ImageEntry[]
    index: number
    favorites: ReadonlySet<string>
    // Métadonnées déjà connues du catalogue : une œuvre connue n'a pas besoin
    // d'être relue et complétée à chaque navigation.
    catalog: ReadonlyMap<string, ImageMetadata>
    // Noms, types et visibilité des champs du coffre.
    fieldSchema: FieldSchema
    showAddedPeriod: boolean
    // Durée d'une œuvre en diaporama, choisie dans les réglages du coffre.
    slideSeconds: number
    // Le filtre dossier actif est le lieu de la vue d'où l'on a ouvert l'œuvre.
    // À défaut, la suggestion vient du dossier parent immédiat du fichier.
    folderFilter?: string | null
    // Suggestions ignorées pendant la session, par œuvre, champ et valeur.
    dismissedSuggestions: ReadonlySet<string>
    // Pendant l'animation d'entrée, l'interface de la visionneuse reste tue.
    transitioning?: boolean
    // Pendant la sortie, la visionneuse n'est plus qu'un plan transparent et
    // inerte : le ghost vole vers la vignette, la grille attend dessous.
    exiting?: boolean
    onclose: (payload: { rect: Rect | null; image: ImageEntry }) => void
    onfavoritetoggle: (id: string) => void
    onfavoriteread: (vaultPath: string, id: string, favorite: boolean) => void
    onidentitychange: (vaultPath: string, oldId: string, result: MetadataWriteResult) => void
    // App suit l'œuvre réellement affichée : un index figé au montage
    // divergerait dès la première navigation.
    oncurrentchange: (index: number) => void
    onsuggestiondismiss: (key: string) => void
    onrenamefield: (slug: string, label: string) => Promise<void>
    onhidefield: (slug: string, hidden: boolean) => void
    ondeletefield: (slug: string) => void
    onconvertfield: (prefix: string) => void
  } = $props()

  const IDLE_DELAY_MS = DUR_SLEEP_MS

  // L'index d'entrée n'est lu qu'au montage : la visionneuse est une session,
  // refermée puis remontée à chaque ouverture.
  // svelte-ignore state_referenced_locally
  let current = $state(index)
  // L'identité de l'œuvre affichée survit à une suppression en amont dans la
  // série : l'index seul pointerait alors sur sa voisine.
  // svelte-ignore state_referenced_locally
  let currentId = $state<string | undefined>(images[index]?.id)
  let scale = $state(1)
  let offsetX = $state(0)
  let offsetY = $state(0)
  let dragging = $state(false)
  let idle = $state(false)
  // Tant que le pointeur repose sur une commande, l'interface reste : sans
  // mouvement, le minuteur d'inactivité l'effacerait sous le doigt.
  let controlHovered = $state(false)
  // Même règle pour le clavier : un contrôle focalisé ne doit pas disparaître
  // sous le focus après le délai d'inactivité.
  let controlFocused = $state(false)
  // Bord survolé pour l'aperçu de navigation. La bande n'existe pas comme
  // élément : sa largeur est déduite de la position du pointeur.
  let hoverEdge = $state<NavigationEdge | null>(null)
  let loaded = $state(false)
  let failed = $state(false)
  // Le panneau d'informations accompagne l'œuvre dès son ouverture : la vue
  // plein écran montre l'image et ce qu'on sait d'elle. `I` ou `Échap` le
  // referment pour rendre l'image seule.
  let panelOpen = $state(true)
  // Chaque fermeture du panneau jette les brouillons en cours : les champs
  // sont remontés via la clé d'édition, sans écrire ni rouvrir de dialogue.
  let editEpoch = $state(0)
  // Le renommage dérivé peut échouer après une écriture réussie : on le dit
  // sans laisser croire que les métadonnées n'ont pas été enregistrées.
  let renameNotice = $state<string | null>(null)
  // Les métadonnées sont lues à la demande, à l'ouverture du panneau : ni le
  // scan ni le premier rendu ne paient exiftool pour toute la collection.
  // L'identifiant est conservé avec la donnée : une réponse périmée ne peut pas
  // se faire passer pour celle de l'œuvre affichée.
  let metadata = $state<{ id: string; data: ImageMetadata } | null>(null)
  let metadataStatus = $state<'idle' | 'loading' | 'loaded' | 'failed'>('idle')
  // Dernière entrée du catalogue appliquée au panneau. Les écritures locales et
  // leur diffusion arrivent en deux copies distinctes : comparer les références
  // ne suffit pas, et les proxys d'état de Svelte 5 ont leur propre identité.
  let syncedCatalogEntry: ImageMetadata | null = null
  let metadataRequest = 0
  // Compteur de battement : chaque bascule relance l'animation d'opacité.
  let beat = $state(0)
  // Échec d'écriture par slug : le bouton de réessai du champ booléen s'y
  // accroche. Les champs texte gèrent leur propre brouillon.
  let fieldFailures = $state<Record<string, boolean>>({})
  // Brouillon optimiste des booléens : une case ne revient pas en arrière
  // pendant l'écriture exiftool.
  let booleanDrafts = $state<Record<string, boolean>>({})
  // Renommage d'un champ depuis le panneau : un seul à la fois, et son échec
  // s'affiche ici plutôt que dans la console.
  let renamingSlug = $state<string | null>(null)
  let renameDraft = $state('')
  let renameError = $state<string | null>(null)
  // Valeurs déjà présentes dans la collection, pour l'autocomplétion.
  let vocabulary = $state<Vocabulary>({
    artists: [],
    fields: {},
    tags: []
  })
  let vocabularyLoaded = false
  // Une lecture de métadonnées commencée avant une bascule porte un favori
  // périmé : on la laisse renseigner les champs, pas écraser le cœur.
  const toggles = new Map<string, number>()

  let stageEl: HTMLDivElement | undefined = $state()
  let viewerEl: HTMLDivElement | undefined = $state()
  let infoButtonEl: HTMLButtonElement | undefined = $state()
  // Élément qui a ouvert le panneau : le focus y retourne à la fermeture.
  let panelOpener: HTMLElement | undefined
  let artworkEl: HTMLImageElement | undefined = $state()
  let panelInnerEl: HTMLElement | undefined = $state()
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  // Le `transitionend` ne suffit pas : une transition interrompue, ou supprimée
  // par la réduction de mouvement, laisserait le zoom mal borné.
  let panelClampTimer: ReturnType<typeof setTimeout> | undefined
  let swipeState = resetSwipeState()
  // Couche sortante du feuilletage : elle reste peinte au-dessus de la
  // nouvelle pendant les 280 ms, puis disparaît.
  let outgoing = $state<ImageEntry | null>(null)
  let incomingEl: HTMLDivElement | undefined = $state()
  let outgoingEl: HTMLDivElement | undefined = $state()
  let pageToken = 0
  let pageAnimations: Animation[] = []
  let dragStart = { x: 0, y: 0 }
  let dragOrigin = { x: 0, y: 0 }
  // Le diaporama est un mode de la visionneuse, pas une autre visionneuse :
  // la série reste celle figée à l'ouverture, et sortir rend la vue d'origine.
  let slideshow = $state(false)
  // Fondu enchaîné : l'ancienne couche reste peinte sous la nouvelle et
  // s'efface lentement, sans glissement ni échelle.
  let crossfade = $state(false)
  let slideshowTimer: ReturnType<typeof setTimeout> | undefined
  let crossfadeTimer: ReturnType<typeof setTimeout> | undefined

  const image = $derived(images[current])
  // Le favori suit l'œuvre affichée, pas l'œuvre d'entrée : on navigue à
  // l'intérieur de la visionneuse sans remonter l'index à App.
  const favorite = $derived(image !== undefined && favorites.has(image.id))
  const imageMetadata = $derived(metadata?.id === image?.id ? metadata.data : null)
  // Le chemin se lit depuis le dossier qui contient l'œuvre, jamais depuis le
  // fichier lui-même : c'est le lieu qui intéresse l'amateur.
  const relativeFolder = $derived(image ? parentFolder(image.relativePath) : '')
  const revealLabel = /Windows/.test(navigator.userAgent) ? "l'Explorateur" : 'le Finder'
  const panelShortcut = /Windows/.test(navigator.userAgent) ? 'Ctrl+Maj+E' : '⌘⇧E'
  // Le filtre dossier, quand il est actif, est le lieu de la vue d'origine ;
  // sinon seul le dossier parent immédiat de l'œuvre parle.
  const suggestionFolder = $derived(folderFilter ?? relativeFolder)
  const artistSuggestionValue = $derived(
    metadataStatus === 'loaded' &&
      imageMetadata &&
      !imageMetadata.artist.trim() &&
      suggestionFolder
      ? folderSuggestion(suggestionFolder)
      : null
  )
  // Champs custom visibles, dans l'ordre du schéma. Un champ masqué est lu
  // mais n'apparaît nulle part dans l'interface.
  const shownFields = $derived(visibleFields(fieldSchema))
  // Tags préfixés inconnus du schéma : proposés à la conversion, jamais adoptés
  // tout seuls. Un seul bouton par préfixe.
  const unknownPrefixedTags = $derived.by(() => {
    const known = new Set(fieldSchema.custom.map((field) => field.slug))
    const seen = new Set<string>()
    const found: Array<{ prefix: string; tag: string }> = []
    for (const tag of imageMetadata?.tags ?? []) {
      const parts = splitKeyword(tag)
      if (!parts || known.has(parts.prefix) || seen.has(parts.prefix)) {
        continue
      }
      seen.add(parts.prefix)
      found.push({ prefix: parts.prefix, tag })
    }
    return found
  })
  function fieldOptions(field: CustomField): string[] {
    const extra = vocabulary.fields[field.slug] ?? []
    if (field.slug === 'type') {
      return mergeOptions(TYPE_OPTIONS, extra)
    }
    if (field.slug === 'mouvement') {
      return mergeOptions(MOVEMENT_OPTIONS, extra)
    }
    return extra
  }
  function fieldSuggestionValue(field: CustomField): string | null {
    if (field.kind !== 'text' || metadataStatus !== 'loaded' || !imageMetadata) {
      return null
    }
    if ((imageMetadata.fields[field.slug] ?? []).length > 0 || !suggestionFolder) {
      return null
    }
    return folderSuggestion(suggestionFolder)
  }
  const yearSuggestionValue = $derived(
    metadataStatus === 'loaded' &&
      imageMetadata &&
      !imageMetadata.year.trim() &&
      suggestionFolder
      ? yearSuggestion(suggestionFolder)
      : null
  )
  const tagSuggestionValue = $derived.by(() => {
    if (metadataStatus !== 'loaded' || !imageMetadata || !suggestionFolder) {
      return null
    }
    const value = folderSuggestion(suggestionFolder)
    if (!value) {
      return null
    }
    const normalized = normalizeText(value)
    return imageMetadata.tags.some((tag) => normalizeText(tag) === normalized)
      ? null
      : value
  })
  const displayTitle = $derived(imageMetadata?.title || image?.name || '')
  // Le repère de période n'a de sens que si l'on vient de la timeline.
  const addedPeriod = $derived(
    showAddedPeriod && image ? formatAddedPeriod(image.addedAt) : null
  )
  const previousImage = $derived(current > 0 ? images[current - 1] : undefined)
  const nextImage = $derived(
    current < images.length - 1 ? images[current + 1] : undefined
  )
  // L'aperçu se tait dès que le regard est occupé ailleurs ; la flèche reste.
  // L'aperçu reste offert panneau ouvert : la flèche est déjà décalée au bord de
  // la scène, l'aperçu se pose donc à gauche du panneau, jamais dessus.
  const previewAllowed = $derived(scale === 1)
  const previewEdge = $derived(previewAllowed ? hoverEdge : null)

  // Une suppression ou un déplacement externe peut changer la série sous la
  // visionneuse. L'œuvre regardée garde sa place logique tant qu'elle existe ;
  // sinon l'index est ramené dans les bornes au lieu de pointer dans le vide.
  $effect(() => {
    const ids = images.map((entry) => entry.id)
    untrack(() => {
      const resolution = resolveCurrentIndex(ids, currentId, current)
      if (!resolution) {
        return
      }
      if (resolution.index !== current || resolution.id !== currentId) {
        current = resolution.index
        currentId = resolution.id
        oncurrentchange(resolution.index)
      }
    })
  })

  // La sortie part du rectangle réellement affiché : zoom et panneau compris.
  // L'œuvre courante voyage avec le rectangle, car App ne connaît pas l'index
  // atteint après navigation.
  function requestClose(): void {
    if (!image) {
      return
    }
    // Un battement en cours ne doit pas survivre au départ de l'œuvre.
    beat = 0
    const fallbackRatio =
      image.width > 0 && image.height > 0 ? image.width / image.height : 0
    const rect = artworkEl ? displayedRectOf(artworkEl, fallbackRatio) : null
    onclose({ rect, image })
  }

  function resetView(): void {
    scale = 1
    offsetX = 0
    offsetY = 0
    dragging = false
    loaded = false
    failed = false
  }

  function cancelPageTransition(): void {
    pageToken += 1
    for (const animation of pageAnimations) {
      animation.cancel()
    }
    pageAnimations = []
    clearTimeout(crossfadeTimer)
    crossfadeTimer = undefined
    crossfade = false
    outgoing = null
  }

  function playCrossfade(): void {
    if (prefersReducedMotion()) {
      crossfade = false
      outgoing = null
      return
    }
    const token = pageToken
    crossfade = true
    crossfadeTimer = setTimeout(() => {
      crossfadeTimer = undefined
      if (token !== pageToken) {
        return
      }
      crossfade = false
      outgoing = null
    }, SLIDE_FADE_MS)
  }

  function clearSlideshowTimer(): void {
    clearTimeout(slideshowTimer)
    slideshowTimer = undefined
  }

  // La durée court à partir du moment où l'œuvre est posée : un changement
  // manuel relance une durée pleine.
  function scheduleSlideshow(): void {
    clearSlideshowTimer()
    if (!slideshow || images.length <= 1) {
      return
    }
    slideshowTimer = setTimeout(() => {
      slideshowTimer = undefined
      if (!slideshow) {
        return
      }
      move(1, { fade: true, loop: true })
      scheduleSlideshow()
    }, slideDurationMs(slideSeconds))
  }

  function startSlideshow(): void {
    if (!image) {
      return
    }
    // Le panneau se referme sans écrire : ses brouillons sont abandonnés,
    // comme à toute fermeture.
    panelOpen = false
    editEpoch += 1
    panelOpener = undefined
    renameNotice = null
    fieldFailures = {}
    cancelPageTransition()
    resetView()
    slideshow = true
    // Le focus quitte le panneau refermé : sans cela, Espace resterait capté
    // par un champ devenu inerte.
    viewerEl?.focus()
    scheduleSlideshow()
  }

  // Quitter le diaporama ne quitte pas la visionneuse : Échap et Espace rendent
  // l'interface et laissent l'œuvre affichée sous les yeux.
  function stopSlideshow(): void {
    if (!slideshow) {
      return
    }
    clearSlideshowTimer()
    cancelPageTransition()
    slideshow = false
    wake()
    viewerEl?.focus()
  }

  async function playPageTransition(direction: PageDirection): Promise<void> {
    const token = ++pageToken
    await tick()
    if (token !== pageToken) {
      return
    }
    if (!incomingEl || !outgoingEl) {
      outgoing = null
      return
    }

    const geometry = pageTurnGeometry(direction)
    const duration = motionDuration(DUR_MOVE_MS)
    const incomingAnimation = incomingEl.animate(
      [
        { transform: `translateX(${geometry.incomingFromX}px)`, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 }
      ],
      { duration, easing: EASE_SETTLE, fill: 'forwards' }
    )
    const outgoingAnimation = outgoingEl.animate(
      [
        { transform: 'translateX(0)', opacity: 1 },
        { transform: `translateX(${geometry.outgoingToX}px)`, opacity: 0 }
      ],
      { duration, easing: EASE_SETTLE, fill: 'forwards' }
    )
    pageAnimations = [incomingAnimation, outgoingAnimation]

    try {
      await Promise.all([incomingAnimation.finished, outgoingAnimation.finished])
    } catch {
      return
    }
    if (token !== pageToken) {
      return
    }
    incomingAnimation.cancel()
    outgoingAnimation.cancel()
    pageAnimations = []
    outgoing = null
  }

  $effect(() => {
    return () => {
      for (const animation of pageAnimations) {
        animation.cancel()
      }
      pageAnimations = []
    }
  })

  $effect(() => {
    return () => {
      clearSlideshowTimer()
      clearTimeout(crossfadeTimer)
    }
  })

  function move(
    delta: number,
    options: { fade?: boolean; loop?: boolean } = {}
  ): void {
    if (transitioning || exiting) {
      return
    }
    const next = options.loop
      ? wrapSlideIndex(current, delta, images.length)
      : moveIndex(current, delta, images.length)
    if (next === current) {
      return
    }

    const previous = image
    const animate =
      previous !== undefined &&
      shouldAnimatePageTurn(scale, prefersReducedMotion())
    // Une navigation pendant le geste interrompt le précédent et repart de
    // l'état visible, sans file d'attente.
    cancelPageTransition()

    // Toute lecture en vol devient périmée dès qu'on change d'œuvre, panneau
    // ouvert ou non : sa réponse ne doit jamais s'appliquer à la suivante.
    metadataRequest++
    metadata = null
    metadataStatus = 'idle'
    renameNotice = null
    // Un échec d'écriture appartient à l'œuvre quittée.
    fieldFailures = {}
    beat = 0
    current = next
    currentId = images[next]?.id
    oncurrentchange(next)
    resetView()

    if (options.fade && previous !== undefined) {
      outgoing = previous
      playCrossfade()
    } else if (animate) {
      outgoing = previous
      void playPageTransition(delta > 0 ? 'next' : 'previous')
    }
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

  // La largeur du panneau change : on borne le zoom une fois la transition
  // posée, sans dépendre du seul `transitionend`.
  function schedulePanelClamp(): void {
    clearTimeout(panelClampTimer)
    panelClampTimer = setTimeout(() => {
      panelClampTimer = undefined
      clampOffset()
    }, motionDuration(DUR_MOVE_MS))
  }

  function onWheel(event: WheelEvent): void {
    // Pendant le diaporama, la molette ne zoome pas et ne réveille rien.
    if (slideshow) {
      return
    }
    wake()
    // Pendant l'entrée ou la sortie, la visionneuse ne répond pas au geste.
    if (transitioning || exiting) {
      return
    }

    const deltaX = normalizeWheelDelta(event.deltaX, event.deltaMode)
    const deltaY = normalizeWheelDelta(event.deltaY, event.deltaMode)
    const axis = wheelAxis(deltaX, deltaY)
    if (axis === 'none') {
      return
    }
    event.preventDefault()

    if (axis === 'vertical') {
      swipeState = clearSwipeAccumulation(swipeState)
      scale = nextScale(scale, deltaY)
      clampOffset()
      return
    }

    // Un geste ambigu ne devine ni le zoom ni la navigation : il est ignoré.
    if (axis === 'ambiguous') {
      swipeState = clearSwipeAccumulation(swipeState)
      return
    }

    const result = interpretSwipe(
      swipeState,
      deltaX,
      performance.now(),
      scale > 1
    )
    swipeState = result.state
    if (result.direction) {
      move(result.direction === 'next' ? 1 : -1)
    }
  }

  async function loadMetadata(id: string): Promise<void> {
    const request = ++metadataRequest
    const togglesAtStart = toggles.get(id) ?? 0
    metadataStatus = 'loading'
    metadata = null
    try {
      const result = await loadCurrentMetadata(
        (imageId) => window.api.readMetadata(vaultPath, imageId),
        id,
        () => request !== metadataRequest
      )
      if (result === null) {
        return
      }
      metadata = { id, data: result }
      metadataStatus = 'loaded'
      renameNotice = null
      // Le fichier gagne sur le cache de démarrage : le cœur visible se
      // rafraîchit dès que l'étiquette réelle est connue. Sauf si une bascule
      // a eu lieu entre-temps : sa réponse serait périmée.
      if ((toggles.get(id) ?? 0) === togglesAtStart) {
        onfavoriteread(vaultPath, id, result.favorite)
      }
    } catch (error) {
      if (request !== metadataRequest) {
        return
      }
      metadataStatus = 'failed'
      console.error(`Métadonnées illisibles : ${id}`, error)
    }
  }

  async function closePanel(): Promise<void> {
    panelOpen = false
    // Fermer le panneau abandonne les brouillons : la clé des champs inclut
    // cet epoch, donc les composants sont remontés à la prochaine ouverture.
    editEpoch += 1
    renameNotice = null
    fieldFailures = {}
    wake()
    // Le focus revient à celui qui a ouvert le panneau ; au clavier, c'est la
    // visionneuse qui le portait déjà. Il faut attendre que la classe `.idle`
    // soit retirée, sinon le focus est refusé sur un bouton encore masqué.
    const opener = panelOpener ?? viewerEl
    panelOpener = undefined
    await tick()
    const target = opener instanceof HTMLElement && opener.isConnected ? opener : viewerEl
    target?.focus()
    schedulePanelClamp()
  }

  function noteToggle(id: string): void {
    toggles.set(id, (toggles.get(id) ?? 0) + 1)
    onfavoritetoggle(id)
  }

  function toggleFavorite(): void {
    if (!image || slideshow) {
      return
    }
    noteToggle(image.id)
    if (!prefersReducedMotion()) {
      beat++
    }
    wake()
  }

  async function loadVocabulary(force = false): Promise<void> {
    if (vocabularyLoaded && !force) {
      return
    }
    try {
      vocabulary = await window.api.getVocabulary(vaultPath)
      vocabularyLoaded = true
    } catch (error) {
      console.error('Autocomplétion indisponible', error)
    }
  }

  // L'écriture ne met à jour l'état local qu'après succès : en cas d'échec, le
  // champ garde sa saisie et affiche son bouton de réessai. Tous les champs
  // passent par ici, pour qu'aucun n'oublie renommage ni vocabulaire.
  async function applyWrite(id: string, changes: MetadataChanges): Promise<void> {
    const result = await window.api.writeMetadata(vaultPath, id, changes)
    if (image?.id === id && imageMetadata) {
      metadata = { id: result.id, data: result.metadata }
    }
    renameNotice = result.renameError ?? null
    if (result.id !== id) {
      onidentitychange(vaultPath, id, result)
    }
    void loadVocabulary(true)
  }

  async function commitField(
    field: 'title' | 'artist' | 'year' | 'comment',
    value: string
  ): Promise<void> {
    const id = image?.id
    if (!id || !imageMetadata) {
      return
    }
    await applyWrite(id, { [field]: value })
  }

  async function commitTags(tags: string[]): Promise<void> {
    const id = image?.id
    if (!id || !imageMetadata) {
      return
    }
    // L'état Svelte est un proxy : il faut une copie simple pour le clone
    // structuré d'Electron.
    await applyWrite(id, { tags: [...tags] })
  }

  // Une écriture de champ remplace les seules valeurs du slug nommé ; le
  // fichier conserve les autres champs et les tags libres.
  async function commitFields(slug: string, values: string[]): Promise<void> {
    const id = image?.id
    if (!id || !imageMetadata) {
      return
    }
    const failures = { ...fieldFailures }
    delete failures[slug]
    fieldFailures = failures
    try {
      // Même précaution que pour les tags : l'état Svelte est un proxy.
      await applyWrite(id, { fields: { [slug]: [...values] } })
    } catch (error) {
      fieldFailures = { ...fieldFailures, [slug]: true }
      throw error
    }
  }

  // Le brouillon suit l'état du fichier, sauf pendant une saisie en vol :
  // l'effet ne dépend que des métadonnées, pas du brouillon.
  $effect(() => {
    if (metadataStatus !== 'loaded' || !imageMetadata) {
      return
    }
    const next: Record<string, boolean> = {}
    for (const field of shownFields) {
      if (field.kind === 'boolean') {
        next[field.slug] = (imageMetadata.fields[field.slug] ?? []).some(
          (value) => value === 'true'
        )
      }
    }
    booleanDrafts = next
  })

  // Changer d'œuvre abandonne le renommage en cours ; refermer le panneau
  // aussi, comme pour les autres brouillons.
  $effect(() => {
    void image?.id
    renamingSlug = null
    renameError = null
  })
  $effect(() => {
    if (!panelOpen) {
      renamingSlug = null
      renameError = null
    }
  })

  function toggleBoolean(field: CustomField): void {
    const next = !(booleanDrafts[field.slug] ?? false)
    booleanDrafts = { ...booleanDrafts, [field.slug]: next }
    void commitFields(field.slug, next ? ['true'] : []).catch(() => {})
  }

  function retryBoolean(field: CustomField): void {
    const next = booleanDrafts[field.slug] ?? false
    void commitFields(field.slug, next ? ['true'] : []).catch(() => {})
  }

  // Gestes du panneau sur un champ visible : renommer, masquer, supprimer.
  function beginRename(field: CustomField): void {
    renamingSlug = field.slug
    renameDraft = field.label
    renameError = null
  }

  function cancelRename(): void {
    renamingSlug = null
    renameError = null
  }

  async function submitRename(field: CustomField): Promise<void> {
    const label = renameDraft.trim()
    if (label === field.label) {
      cancelRename()
      return
    }
    const problem = labelError(fieldSchema, label, field.slug)
    if (problem) {
      renameError = problem
      return
    }
    if (
      !BASE_SLUGS.has(field.slug) &&
      slugify(label) !== field.slug &&
      !confirm(
        'Renommer ce champ mettra à jour son préfixe sur les fichiers concernés. Continuer ?'
      )
    ) {
      return
    }
    try {
      await onrenamefield(field.slug, label)
      cancelRename()
    } catch (error) {
      renameError = error instanceof Error ? error.message : 'Champ non renommé.'
    }
  }

  function deleteShownField(field: CustomField): void {
    if (!confirm(`Supprimer le champ « ${field.label} » ? Ses tags redeviendront libres.`)) {
      return
    }
    ondeletefield(field.slug)
  }

  type SuggestionField = string

  function suggestionKey(field: SuggestionField, value: string): string {
    return `${vaultPath}\u0000${image?.id ?? ''}\u0000${field}\u0000${value}`
  }

  function isSuggestionDismissed(field: SuggestionField, value: string): boolean {
    return dismissedSuggestions.has(suggestionKey(field, value))
  }

  function dismissSuggestion(field: SuggestionField, value: string): void {
    onsuggestiondismiss(suggestionKey(field, value))
  }

  // La proposition n'existe que dans le champ qui a le focus. On la construit
  // ici pour que les quatre champs partagent la même règle d'ignorance.
  function buildSuggestion(
    field: SuggestionField,
    label: string,
    value: string | null,
    accept: (value: string) => Promise<void>
  ): FieldSuggestion | null {
    if (!value || isSuggestionDismissed(field, value)) {
      return null
    }
    return {
      label,
      value,
      onaccept: () => accept(value),
      ondismiss: () => dismissSuggestion(field, value)
    }
  }

  async function revealCurrent(): Promise<void> {
    if (!image) {
      return
    }
    try {
      await window.api.revealImage(vaultPath, image.id)
    } catch (error) {
      // Le chemin peut avoir disparu entre le scan et le clic : l'action reste
      // sans effet, mais l'échec ne doit pas passer sous silence.
      console.error('Révélation dans le Finder impossible', error)
    }
  }

  // Ouvrir le tiroir rétrécit la scène : les bornes du zoom changent, et
  // `transitionend` les corrige une fois la largeur posée. Le focus entre
  // dans le contenu défilant pour qu'un texte long se parcoure au clavier.
  // L'ouvreur est transmis explicitement : le bouton le fournit, le clavier
  // retombe sur la visionneuse.
  async function toggleInfo(opener?: HTMLElement): Promise<void> {
    if (slideshow) {
      return
    }
    if (panelOpen) {
      void closePanel()
      return
    }
    panelOpen = true
    panelOpener = opener ?? viewerEl
    wake()
    await tick()
    // Deux clics rapides ou un clic suivi de `I` ont pu refermer le panneau
    // entre-temps : ne pas focaliser un contenu déjà refermé.
    if (panelOpen) {
      panelInnerEl?.focus()
    }
    schedulePanelClamp()
  }

  function onPointerDown(event: PointerEvent): void {
    if (slideshow) {
      return
    }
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

  // Une seule source : la bande de bord. Le survol d'un bouton n'est pas un
  // second déclencheur ; la croix et le bouton d'informations, qui vivent dans
  // la même marge, ne doivent pas faire surgir l'aperçu.
  function updateEdgeHover(event: PointerEvent): void {
    // Le pointeur ne rallume ni curseur, ni commandes, ni aperçu.
    if (slideshow) {
      hoverEdge = null
      return
    }
    if (!previewAllowed || !viewerEl) {
      hoverEdge = null
      wake()
      return
    }
    const target = event.target
    // Le panneau occupe le bord droit : le survoler ne doit pas allumer la
    // flèche « suivante » cachée derrière lui.
    if (target instanceof Element && target.closest('#viewer-info-panel')) {
      hoverEdge = null
      wake()
      return
    }
    if (
      target instanceof Element &&
      target.closest('.control') &&
      !target.closest('.edge')
    ) {
      hoverEdge = null
      wake()
      return
    }
    // L'aperçu déborde de la bande : tant que le pointeur est sur la flèche ou
    // sur l'aperçu lui-même, le bord reste actif et le clic peut naviguer.
    if (target instanceof Element) {
      const edge = target.closest('.edge')
      if (edge) {
        hoverEdge = edge.classList.contains('previous') ? 'previous' : 'next'
        wake()
        return
      }
    }
    const bounds = viewerEl.getBoundingClientRect()
    hoverEdge = edgeUnderPointer(
      event.clientX - bounds.left,
      bounds.width,
      previousImage !== undefined,
      nextImage !== undefined
    )
    wake()
  }

  function holdInterface(): void {
    controlHovered = true
    wake()
  }

  function releaseInterface(): void {
    controlHovered = false
    wake()
  }

  function holdFocus(): void {
    controlFocused = true
    wake()
  }

  function releaseFocus(): void {
    controlFocused = false
    wake()
  }

  // Curseur et commandes s'effacent ensemble : en contemplation, l'interface
  // ne doit pas exister. Une commande survolée ou focalisée, ou la bande de
  // bord survolée, suspend l'effacement.
  function wake(): void {
    idle = false
    clearTimeout(idleTimer)
    if (controlHovered || controlFocused || hoverEdge !== null) {
      return
    }
    idleTimer = setTimeout(() => {
      idle = true
    }, IDLE_DELAY_MS)
  }

  $effect(() => {
    wake()
    return () => clearTimeout(idleTimer)
  })

  $effect(() => {
    return () => clearTimeout(panelClampTimer)
  })

  // Image zoomée : l'aperçu disparaît et la bande ne retient plus l'interface.
  // Le minuteur reprend son cours. Panneau ouvert, l'aperçu reste offert.
  $effect(() => {
    if (!previewAllowed && hoverEdge !== null) {
      hoverEdge = null
      wake()
    }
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
    const neighbours = slideshow
      ? [
          images[wrapSlideIndex(current, -1, images.length)],
          images[wrapSlideIndex(current, 1, images.length)]
        ]
      : [images[current - 1], images[current + 1]]
    const preloads = neighbours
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

  // Complète les métadonnées absentes dès qu'une œuvre est ouverte, sans
  // attendre le panneau. Une œuvre déjà connue du catalogue n'est pas relue :
  // le préchauffage s'en est chargé.
  $effect(() => {
    const id = image?.id
    if (!id || panelOpen || catalog.has(id)) {
      return
    }
    void window.api.backfillMetadata(vaultPath, id).catch((error) => {
      console.error(`Métadonnées non complétées : ${id}`, error)
    })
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

  // Les métadonnées traversent l'IPC en copies : comparer les références ne
  // dit rien de leur contenu. Elles sont petites, une comparaison explicite
  // suffit et évite de réinitialiser un brouillon pour un écho identique.
  function sameMetadata(a: ImageMetadata, b: ImageMetadata): boolean {
    if (
      a.title !== b.title ||
      a.artist !== b.artist ||
      a.year !== b.year ||
      a.favorite !== b.favorite ||
      a.comment !== b.comment ||
      a.tags.length !== b.tags.length ||
      a.tags.some((tag, index) => tag !== b.tags[index])
    ) {
      return false
    }
    const keys = Object.keys(a.fields)
    if (keys.length !== Object.keys(b.fields).length) {
      return false
    }
    return keys.every((key) => {
      const left = a.fields[key] ?? []
      const right = b.fields[key] ?? []
      return (
        left.length === right.length &&
        left.every((value, index) => value === right[index])
      )
    })
  }

  // Une modification externe arrive par le catalogue : le panneau ouvert suit
  // sans relire exiftool. Les champs non modifiés se resynchronisent ; un
  // brouillon local garde sa saisie.
  //
  // L'écho d'une écriture locale est une copie égale mais distincte : sans ce
  // garde-fou, l'effet se relancerait à chaque diffusion du catalogue.
  $effect(() => {
    const id = image?.id
    if (!id || !panelOpen || metadataStatus !== 'loaded') {
      return
    }
    const fresh = catalog.get(id)
    if (!fresh || fresh === syncedCatalogEntry) {
      return
    }
    syncedCatalogEntry = fresh
    if (metadata?.id === id && sameMetadata(metadata.data, fresh)) {
      return
    }
    metadata = { id, data: fresh }
  })

  $effect(() => {
    if (panelOpen) {
      void loadVocabulary()
    }
  })

  $effect(() => {
    // La grille reste montée sous la visionneuse ; on gèle son défilement pour
    // la retrouver intacte à la sortie.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeydown(event: KeyboardEvent): void {
      // Une saisie dans le panneau ne doit jamais déclencher les raccourcis de
      // la visionneuse, sauf le raccourci global du panneau : `i` se tape,
      // mais ⌘⇧E garde son rôle.
      const target = event.target
      const editing =
        target instanceof HTMLElement &&
        target.closest('input, textarea, [contenteditable="true"]') !== null
      const intent = viewerIntent(event.key, panelOpen, event)
      if (editing && intent !== 'toggle-info') {
        return
      }

      // Pendant le diaporama, l'interface reste éteinte : aucune touche ne
      // rallume les commandes.
      if (!slideshow) {
        wake()
      }
      // Pendant l'entrée ou la sortie, la visionneuse ne répond pas : le ghost
      // vole et l'interface doit rester stable.
      if (transitioning || exiting) {
        return
      }

      if (!intent) {
        return
      }

      event.preventDefault()
      // Une touche maintenue ne déclenche qu'une seule action.
      if (event.repeat) {
        return
      }

      if (slideshow) {
        // Seuls Espace, les flèches et Échap répondent ; I, F et le reste
        // sont ignorés sans bruit.
        if (intent === 'toggle-slideshow') {
          stopSlideshow()
        } else if (intent === 'close') {
          stopSlideshow()
        } else if (intent === 'previous' || intent === 'next') {
          move(intent === 'previous' ? -1 : 1, { fade: true, loop: true })
          scheduleSlideshow()
        }
        return
      }

      if (intent === 'close-panel') {
        void closePanel()
      } else if (intent === 'close') {
        requestClose()
      } else if (intent === 'toggle-info') {
        void toggleInfo()
      } else if (intent === 'toggle-favorite') {
        toggleFavorite()
      } else if (intent === 'toggle-slideshow') {
        startSlideshow()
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

{#snippet neighborPreview(neighbour: ImageEntry)}
  <span class="preview" aria-hidden="true">
    <img src={neighbour.thumbUrl} alt="" draggable="false" />
  </span>
{/snippet}

<div
  bind:this={viewerEl}
  class="viewer"
  class:idle
  class:panel-open={panelOpen}
  class:slideshow
  class:transitioning
  class:exiting
  role="dialog"
  aria-modal="true"
  aria-label="Œuvre en plein écran"
  tabindex="-1"
  onpointermove={updateEdgeHover}
  onpointerleave={() => {
    hoverEdge = null
    releaseInterface()
  }}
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
      ondblclick={() => {
        if (!slideshow) {
          toggleFavorite()
        }
      }}
    >
      <div
        bind:this={incomingEl}
        class="page incoming"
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

      {#if outgoing}
        <div
          bind:this={outgoingEl}
          class="page outgoing"
          class:crossfade
          aria-hidden="true"
        >
          <img
            class="placeholder"
            src={outgoing.thumbUrl}
            alt=""
            draggable="false"
          />
          <img class="artwork loaded" src={outgoing.fullUrl} alt="" draggable="false" />
        </div>
      {/if}
    </div>

    <aside
      id="viewer-info-panel"
      class="panel"
      class:open={panelOpen}
      inert={!panelOpen}
      onpointermove={wake}
      onfocusin={holdFocus}
      onfocusout={releaseFocus}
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
        {#if metadataStatus === 'failed'}
          <p class="notice" role="status">Métadonnées illisibles.</p>
        {/if}

        {#if renameNotice}
          <p class="notice" role="status">
            Métadonnées enregistrées, nom inchangé : {renameNotice}
          </p>
        {/if}

        {#key `${image.id}:${editEpoch}`}
          {#if !fieldSchema.conventional.title.hidden}
            <TextField
              variant="title"
              value={imageMetadata?.title ?? ''}
              placeholder={metadataStatus === 'loading' ? '…' : image.name}
              disabled={metadataStatus !== 'loaded'}
              oncommit={(value) => commitField('title', value)}
            />
          {/if}

          {#if !fieldSchema.conventional.artist.hidden}
            <TextField
              label={fieldSchema.conventional.artist.label}
              value={imageMetadata?.artist ?? ''}
              placeholder={metadataStatus === 'loading' ? '…' : ''}
              disabled={metadataStatus !== 'loaded'}
              suggestions={vocabulary.artists}
              listId="artist-options"
              suggestion={buildSuggestion('artist', 'artiste', artistSuggestionValue, (value) =>
                commitField('artist', value)
              )}
              oncommit={(value) => commitField('artist', value)}
            />
          {/if}

          {#each shownFields as field (field.slug)}
            {#if field.kind === 'boolean'}
              <div class="field">
                <label class="seen">
                  <input
                    type="checkbox"
                    checked={booleanDrafts[field.slug] ?? false}
                    disabled={metadataStatus !== 'loaded'}
                    onchange={() => toggleBoolean(field)}
                  />
                  {field.label}
                </label>
                {#if fieldFailures[field.slug]}
                  <button type="button" class="retry" onclick={() => retryBoolean(field)}>
                    non enregistré
                  </button>
                {/if}
              </div>
            {:else}
              <MultiSelect
                label={field.label}
                values={imageMetadata?.fields[field.slug] ?? []}
                options={fieldOptions(field)}
                disabled={metadataStatus !== 'loaded'}
                suggestion={buildSuggestion(
                  field.slug,
                  field.label.toLowerCase(),
                  fieldSuggestionValue(field),
                  (value) => commitFields(field.slug, [value])
                )}
                onchange={(values) => commitFields(field.slug, values)}
              />
            {/if}
            {#if renamingSlug === field.slug}
              <div class="field-actions rename-field">
                <input
                  type="text"
                  bind:value={renameDraft}
                  aria-label={`Nouveau nom de ${field.label}`}
                  onkeydown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void submitRename(field)
                    } else if (event.key === 'Escape') {
                      event.preventDefault()
                      cancelRename()
                    }
                  }}
                />
                <button type="button" onclick={() => void submitRename(field)}>
                  Valider
                </button>
                <button type="button" onclick={cancelRename}>Annuler</button>
              </div>
              {#if renameError}
                <p class="notice" role="alert">{renameError}</p>
              {/if}
            {:else}
              <div class="field-actions">
                <button type="button" onclick={() => beginRename(field)}>
                  Renommer
                </button>
                <button type="button" onclick={() => onhidefield(field.slug, true)}>
                  Masquer
                </button>
                <button type="button" onclick={() => deleteShownField(field)}>
                  Supprimer
                </button>
              </div>
            {/if}
          {/each}

          {#if unknownPrefixedTags.length > 0}
            <div class="field">
              <span class="label">Tags à transformer</span>
              {#each unknownPrefixedTags as entry (entry.prefix)}
                <button
                  type="button"
                  class="field-convert"
                  onclick={() => onconvertfield(entry.prefix)}
                >
                  Transformer « {entry.tag} » en champ
                </button>
              {/each}
            </div>
          {/if}

          {#if !fieldSchema.conventional.year.hidden}
            <TextField
              label={fieldSchema.conventional.year.label}
              value={imageMetadata?.year ?? ''}
              placeholder={metadataStatus === 'loading' ? '…' : '1888'}
              disabled={metadataStatus !== 'loaded'}
              suggestion={buildSuggestion('year', 'année', yearSuggestionValue, (value) =>
                commitField('year', value)
              )}
              oncommit={(value) => commitField('year', value)}
            />
          {/if}

          <TagEditor
            tags={imageMetadata?.tags ?? []}
            disabled={metadataStatus !== 'loaded'}
            suggestions={vocabulary.tags}
            listId="tag-options"
            suggestion={buildSuggestion('tag', 'tag', tagSuggestionValue, (value) =>
              commitTags([...(imageMetadata?.tags ?? []), value])
            )}
            onchange={commitTags}
          />

          {#if !fieldSchema.conventional.comment.hidden}
            <CommentField
              value={imageMetadata?.comment ?? ''}
              disabled={metadataStatus !== 'loaded'}
              oncommit={(value) => commitField('comment', value)}
            />
          {/if}
        {/key}

        {#if !fieldSchema.conventional.favorite.hidden}
          <div class="field">
            <span class="label">{fieldSchema.conventional.favorite.label}</span>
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
                title={favorite
                  ? 'Retirer cette œuvre des favoris'
                  : 'Ajouter cette œuvre aux favoris'}
                onclick={toggleFavorite}
              >
                <Heart size={16} filled={favorite} />
              </button>
            {/if}
          </div>
        {/if}

        <div class="field">
          <span class="label">Date d'ajout</span>
          <p class="value">{formatAddedAt(image.addedAt)}</p>
        </div>

        <div class="field">
          <span class="label">Dossier</span>
          <button
            type="button"
            class="path"
            aria-label={`Révéler l'œuvre dans ${revealLabel}`}
            title={`Révéler l'œuvre dans ${revealLabel}`}
            onclick={() => void revealCurrent()}
          >
            {relativeFolder || 'Racine du coffre'}
          </button>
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

  <button
    bind:this={infoButtonEl}
    class="control panel-toggle"
    type="button"
    aria-label={panelOpen ? 'Fermer le panneau d’informations' : 'Ouvrir le panneau d’informations'}
    title={`${panelOpen ? 'Fermer' : 'Ouvrir'} le panneau d’informations (${panelShortcut})`}
    aria-expanded={panelOpen}
    aria-controls="viewer-info-panel"
    aria-keyshortcuts="Meta+Shift+E Control+Shift+E"
    onpointerenter={holdInterface}
    onpointerleave={releaseInterface}
    onfocusin={holdFocus}
    onfocusout={releaseFocus}
    onclick={() => void toggleInfo(infoButtonEl)}
  >
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <rect x="2.75" y="3.75" width="14.5" height="12.5" rx="1.5" />
      {#if panelOpen}
        <rect class="panel-fill" x="12" y="4.25" width="5" height="11.5" rx="1" />
      {/if}
      <path d="M11.75 4v12" />
    </svg>
  </button>

  <div
    class="controls"
    role="presentation"
    onfocusin={holdFocus}
    onfocusout={releaseFocus}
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
      title="Quitter le plein écran"
      onpointerenter={holdInterface}
      onpointerleave={releaseInterface}
      onclick={requestClose}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>

    {#if previousImage}
      <div class="edge previous" class:previewing={previewEdge === 'previous'}>
        <button
          class="control"
          type="button"
          aria-label="Œuvre précédente"
          title="Œuvre précédente"
          onpointerenter={holdInterface}
          onpointerleave={releaseInterface}
          onclick={() => move(-1)}
        >
          <svg
            class="glyph"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {@render neighborPreview(previousImage)}
        </button>
      </div>
    {/if}

    {#if nextImage}
      <div class="edge next" class:previewing={previewEdge === 'next'}>
        <button
          class="control"
          type="button"
          aria-label="Œuvre suivante"
          title="Œuvre suivante"
          onpointerenter={holdInterface}
          onpointerleave={releaseInterface}
          onclick={() => move(1)}
        >
          <svg
            class="glyph"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
          {@render neighborPreview(nextImage)}
        </button>
      </div>
    {/if}
  </div>

  {#if addedPeriod}
    <p class="added-period">{addedPeriod}</p>
  {/if}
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

  /* Pendant que le ghost vole, la visionneuse est un simple fond de papier :
     aucun contrôle, aucun repère ne s'affiche derrière lui. */
  .viewer.transitioning .stage,
  .viewer.transitioning .controls,
  .viewer.transitioning .added-period {
    opacity: 0;
    visibility: hidden;
    transition: none;
  }

  /* Sortie : la grille affleure sous la visionneuse pendant que le ghost
     rejoint sa vignette. Aucun contrôle, aucune œuvre résiduelle. */
  .viewer.exiting {
    background: transparent;
  }

  .viewer.exiting .stage,
  .viewer.exiting .panel,
  .viewer.exiting .controls,
  .viewer.exiting .added-period {
    opacity: 0;
    visibility: hidden;
    transition: none;
  }

  .stage {
    position: relative;
    flex: 1 1 auto;
    width: auto;
    min-width: 0;
    height: 100%;
    overflow: hidden;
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

  .page {
    position: absolute;
    inset: 0;
  }

  /* La couche sortante est peinte au-dessus de la nouvelle ; elle ne capte
     rien et disparaît à la fin du geste. */
  .page.outgoing {
    pointer-events: none;
  }

  .artwork {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    opacity: 0;
    transition: opacity var(--dur-touch) var(--ease-settle);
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
    transition: width var(--dur-move) var(--ease-settle);
  }

  .panel.open {
    width: min(340px, 60vw);
    box-shadow: inset 1px 0 0 rgb(58 54 48 / 14%);
  }

  .panel-inner {
    display: flex;
    width: min(340px, 60vw);
    height: 100%;
    flex-direction: column;
    gap: 14px;
    padding: 76px 28px 32px;
    overflow-y: auto;
    overflow-x: hidden;
    /* Focus programmatique à l'ouverture : le panneau est déjà visible, un
       cadre autour de tout son contenu serait du bruit. */
    outline: none;
    opacity: 0;
    transition: opacity var(--dur-touch) var(--ease-leave);
  }

  .panel.open .panel-inner {
    opacity: 1;
    transition: opacity var(--dur-ui) var(--ease-settle);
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

  .path {
    align-self: flex-start;
    padding: 0;
    color: var(--muted);
    font-size: 13px;
    line-height: 1.5;
    text-align: left;
    overflow-wrap: anywhere;
    background: none;
    border: 0;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .path:hover {
    color: var(--ink);
  }

  .path:focus-visible {
    color: var(--ink);
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .notice {
    margin: 4px 0 0;
    color: var(--muted);
    font-size: 12px;
  }

  .seen {
    display: inline-flex;
    gap: 7px;
    align-items: center;
    font-size: 13px;
    cursor: pointer;
  }

  .seen input {
    width: 13px;
    height: 13px;
    margin: 0;
    accent-color: var(--ink);
  }

  .seen:has(input:focus-visible) {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .field-actions {
    display: flex;
    gap: 12px;
    margin-top: -2px;
  }

  .rename-field {
    align-items: center;
  }

  .rename-field input {
    flex: 1;
    min-width: 0;
    padding: 2px 0;
    color: var(--ink);
    font-family: inherit;
    font-size: 13px;
    background: none;
    border: 0;
    border-bottom: 1px solid var(--muted);
    outline: none;
  }

  .rename-field input:focus-visible {
    border-bottom-color: var(--ink);
  }

  .field-actions button,
  .field-convert {
    align-self: flex-start;
    padding: 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 10px;
    letter-spacing: 0.04em;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .field-actions button:hover,
  .field-convert:hover {
    color: var(--ink);
  }

  .field-actions button:focus-visible,
  .field-convert:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .retry {
    align-self: flex-start;
    padding: 0;
    color: var(--muted);
    font-size: 11px;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .retry:hover {
    color: var(--ink);
  }

  .retry:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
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
    transition: color var(--dur-touch) var(--ease-settle);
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
    animation: favorite-beat calc(var(--dur-move) * 2) both;
  }

  @keyframes favorite-beat {
    0% {
      opacity: 0;
      animation-timing-function: var(--ease-settle);
    }
    50% {
      opacity: 0.65;
      animation-timing-function: var(--ease-leave);
    }
    100% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .favorite-flash {
      animation: none;
      opacity: 0;
    }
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
      opacity var(--dur-ui) var(--ease-settle),
      visibility 0s linear 0s;
  }

  .viewer.idle .controls {
    opacity: 0;
    visibility: hidden;
    transition:
      opacity var(--dur-sleep) var(--ease-leave),
      visibility 0s linear var(--dur-sleep);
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
    transition: opacity var(--dur-touch) var(--ease-settle);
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
    left: 14px;
  }

  /* Le panneau vit sur la droite : son bouton reste à la place de l'ancienne
     croix, toujours visible, même quand le reste de l'interface s'efface. */
  .panel-toggle {
    position: absolute;
    top: 12px;
    right: 14px;
    z-index: 3;
  }

  .panel-toggle .panel-fill {
    fill: currentColor;
    stroke: none;
    opacity: 0.38;
  }

  .added-period {
    position: absolute;
    bottom: 18px;
    left: 28px;
    margin: 0;
    color: var(--muted);
    font-family: var(--serif);
    font-size: 12px;
    letter-spacing: 0.04em;
    pointer-events: none;
    transition: opacity var(--dur-ui) var(--ease-settle);
  }

  .viewer.idle .added-period {
    opacity: 0;
    transition: opacity var(--dur-sleep) var(--ease-leave);
  }

  /* Une flèche par bord, centrée verticalement. Le conteneur ne capte rien :
     seul le bouton, puis l'aperçu visible, prennent le pointeur. */
  .edge {
    position: absolute;
    top: 50%;
    display: flex;
    pointer-events: none;
    transform: translateY(-50%);
  }

  .edge.previous {
    left: 14px;
  }

  .edge.next {
    right: 14px;
    transition: right var(--dur-move) var(--ease-settle);
  }

  /* Panneau ouvert, la flèche suit le bord de la scène, pas celui de la
     fenêtre : elle reste collée à l'image. */
  .viewer.panel-open .edge.next {
    right: calc(min(340px, 60vw) + 14px);
  }

  .edge .control {
    position: relative;
    overflow: visible;
    transition:
      opacity var(--dur-touch) var(--ease-settle),
      background-color var(--dur-touch) var(--ease-settle);
  }

  .edge .glyph {
    transition: opacity var(--dur-touch) var(--ease-settle);
  }

  .edge.previewing .control {
    background: transparent;
    opacity: 1;
    transition:
      opacity var(--dur-touch) var(--ease-settle),
      background-color var(--dur-touch) var(--ease-settle);
  }

  .edge.previewing .glyph {
    opacity: 0;
    transition: opacity var(--dur-touch) var(--ease-settle);
  }

  /* L'aperçu se pose vers l'intérieur depuis le bord extérieur. Aucune flèche
     dans la vignette : le glyphe du disque est la seule. */
  .preview {
    position: absolute;
    top: 50%;
    display: block;
    opacity: 0;
    pointer-events: none;
    transition:
      opacity var(--dur-touch) var(--ease-leave),
      transform var(--dur-touch) var(--ease-leave);
  }

  .edge.previous .preview {
    left: 0;
    transform: translateY(-50%) scale(0.98);
    transform-origin: left center;
  }

  .edge.next .preview {
    right: 0;
    transform: translateY(-50%) scale(0.98);
    transform-origin: right center;
  }

  .edge.previewing .preview {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(-50%) scale(1);
    /* Le constat juge l'apparition trop brutale : elle double la durée d'UI. */
    transition:
      opacity calc(var(--dur-ui) * 2) var(--ease-settle),
      transform calc(var(--dur-ui) * 2) var(--ease-settle);
  }

  .preview img {
    display: block;
    width: auto;
    height: auto;
    max-width: min(140px, 38vw);
    max-height: min(140px, 38vh);
    border-radius: 4px;
    outline: 1px solid rgb(58 54 48 / 12%);
    outline-offset: -1px;
  }

  /* Le diaporama ne montre que l'œuvre : aucune commande, aucun repère, et
     surtout aucun curseur qui trahirait l'interface. */
  .viewer.slideshow {
    background: #2b2926;
    cursor: none;
  }

  .viewer.slideshow .controls,
  .viewer.slideshow .panel,
  .viewer.slideshow .added-period,
  .viewer.slideshow .favorite-flash {
    display: none;
  }

  /* Seule exception à la grammaire des animations : le fondu enchaîné lent
     du diaporama. L'ancienne œuvre reste sous la nouvelle et s'efface. */
  .page.outgoing.crossfade {
    animation: slideshow-fade var(--dur-slide) var(--ease-settle) both;
  }

  @keyframes slideshow-fade {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .page.outgoing.crossfade {
      animation: none;
      opacity: 0;
    }
  }
</style>
