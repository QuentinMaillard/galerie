<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { SvelteMap, SvelteSet } from 'svelte/reactivity'
  import Welcome from './Welcome.svelte'
  import MasonryGrid from './MasonryGrid.svelte'
  import Timeline from './Timeline.svelte'
  import FullscreenViewer from './FullscreenViewer.svelte'
  import Heart from './Heart.svelte'
  import ViewerTransition from './ViewerTransition.svelte'
  import { prefersReducedMotion } from './motion'
  import { displayedRectOf, rectOfElement, resolveExitTarget } from './viewer/transition'
  import type { Rect } from './viewer/transition'
  import LibraryBar from './LibraryBar.svelte'
  import ActiveChips from './ActiveChips.svelte'
  import { buildTimeline } from './timeline/grouping'
  import { bulkChanges } from './library/bulkEdit'
  import type { BulkAction } from './library/bulkEdit'
  import { bulkKeyAction } from './library/bulkKeys'
  import { FavoriteWriter } from './favorites/favoriteWriter'
  import { countVocabulary } from './library/counts'
  import { MOVEMENT_OPTIONS, TYPE_OPTIONS, mergeOptions } from './editing/artOptions'
  import { hasActiveFilters } from './library/filters'
  import type { Filters } from './library/filters'
  import { drawRanks } from './library/random'
  import { keepKnownDimensions } from './library/imageEntries'
  import { filterImages, selectImages } from './library/select'
  import type { SortKey } from './library/sort'
  import type {
    ImageEntry,
    ImageMetadata,
    LibraryUpdate,
    MetadataWriteResult
  } from '../../shared/types'

  let loading = $state(true)
  let sourceFolder = $state<string | null>(null)
  let images = $state<ImageEntry[]>([])
  let metadata = $state(new SvelteMap<string, ImageMetadata>())
  let view = $state<'grid' | 'timeline'>('grid')
  let viewerIndex = $state<number | null>(null)
  // La visionneuse suit l'ordre de la vue qui l'a ouverte : grille ou timeline.
  let viewerSource = $state<'grid' | 'timeline'>('grid')
  // Copie figée à l'ouverture : aucune œuvre ne doit s'évaporer sous le regard
  // parce qu'un filtre ou une édition a changé la sélection.
  let viewerImages = $state<ImageEntry[]>([])
  let error = $state<string | null>(null)
  // État affiché (optimiste) et dernier état connu du fichier : une bascule
  // échouée revient à ce dernier, pas à l'inverse du clic.
  let favorites = $state(new SvelteSet<string>())
  let writeFailure = $state<{ id: string; favorite: boolean } | null>(null)
  // Sélection multiple : elle ne vaut que pour la grille et ne survit ni à un
  // changement de vue, de dossier, de recherche ou de filtre.
  let selectedIds = $state(new SvelteSet<string>())
  let bulkTag = $state('')
  let bulkArtist = $state('')
  let bulkType = $state('')
  let bulkMovement = $state('')
  let bulkBusy = $state(false)
  let bulkFailure = $state<{ failed: number; total: number } | null>(null)
  let bulkRenameNotices = $state<string[]>([])
  const bulkFailedIds = new Set<string>()
  let lastBulkAction: BulkAction | null = null
  // Sélection de la bibliothèque : jamais persistée, remise à zéro au changement
  // de dossier. Le tri ne gouverne que la grille ; recherche et filtres, les
  // deux vues.
  let query = $state('')
  let sort = $state<SortKey>('addedAt')
  let artist = $state<string | null>(null)
  let selectedTypes = $state(new SvelteSet<string>())
  let selectedMovements = $state(new SvelteSet<string>())
  let selectedTags = $state(new SvelteSet<string>())
  let favoritesOnly = $state(false)
  let randomRanks = $state<Map<string, number> | null>(null)
  // Une mention d'échec ne doit jamais rester à vie : elle s'efface dès qu'une
  // écriture du même fichier réussit, et au bout de huit secondes sinon.
  let failureTimer: ReturnType<typeof setTimeout> | null = null
  const persisted = new Set<string>()
  // Numéro du dernier clic par œuvre : une réponse périmée ne peut ni écraser
  // l'état courant ni afficher une erreur fantôme.
  const intents = new Map<string, number>()
  const pending = new Set<string>()
  const writer = new FavoriteWriter(
    (id, favorite) => window.api.setFavorite(id, favorite),
    (id, favorite) => {
      rememberPersisted(id, favorite)
      // Une écriture réussie efface la mention d'échec qui concernait la même
      // œuvre, même si le réessai a été déclenché autrement que par le clic.
      if (writeFailure?.id === id) {
        dismissFailure()
      }
    }
  )
  // Élément qui a ouvert la visionneuse : la vue devient inerte, donc le focus
  // ne peut plus être retrouvé en interrogeant le DOM à la fermeture.
  let trigger: HTMLElement | null = null
  // Ghost qui relie la vignette et le plein écran. `to` vaut null le temps
  // d'une mesure, après montage de l'œuvre.
  type TransitionState = {
    image: ImageEntry
    from: Rect
    to: Rect | null
    mode: 'move' | 'fade'
    direction: 'enter' | 'exit'
  }
  // Objet remplacé en bloc à chaque étape : `raw` préserve l'identité, dont
  // dépendent la mesure asynchrone et la fin d'animation.
  let transition = $state.raw<TransitionState | null>(null)
  // Toute nouvelle action invalide la mesure et l'animation en vol.
  let transitionToken = 0

  const filters = $derived<Filters>({
    artist,
    types: [...selectedTypes],
    movements: [...selectedMovements],
    tags: [...selectedTags],
    favoritesOnly
  })
  const context = $derived({ metadata, favorites })
  const counts = $derived(countVocabulary(images, metadata))
  const bulkSuggestions = $derived({
    tags: counts.tags.map((option) => option.value),
    artists: counts.artists.map((option) => option.value),
    types: mergeOptions(
      TYPE_OPTIONS,
      counts.types.map((option) => option.value)
    ),
    movements: mergeOptions(
      MOVEMENT_OPTIONS,
      counts.movements.map((option) => option.value)
    )
  })
  // Le cœur de la barre reflète la sélection entière : plein seulement si
  // toutes les œuvres sont déjà favorites.
  const bulkAllFavorites = $derived(
    selectedIds.size > 0 && [...selectedIds].every((id) => favorites.has(id))
  )
  const timelineFiltered = $derived(filterImages(images, context, filters, query))
  const gridImages = $derived(
    selectImages(images, context, { query, filters, sort, randomRanks })
  )
  const timeline = $derived(buildTimeline(timelineFiltered))
  const selectionActive = $derived(query.trim() !== '' || hasActiveFilters(filters))
  const emptyLabel = $derived(
    selectionActive ? 'Aucune œuvre' : 'Aucune image trouvée dans ce dossier.'
  )
  // Les puces sont l'état actif visible ; chacune se referme d'un geste. Le
  // cœur de la barre tient déjà lieu de puce pour les favoris : pas de doublon.
  const chips = $derived([
    ...(artist ? [{ label: `Artiste · ${artist}`, onremove: () => (artist = null) }] : []),
    ...[...selectedTypes].map((value) => ({
      label: `Type · ${value}`,
      onremove: () => selectedTypes.delete(value)
    })),
    ...[...selectedMovements].map((value) => ({
      label: `Mouvement · ${value}`,
      onremove: () => selectedMovements.delete(value)
    })),
    ...[...selectedTags].map((value) => ({
      label: `Tag · ${value}`,
      onremove: () => selectedTags.delete(value)
    }))
  ])

  // Toute modification du périmètre visible invalide la sélection : une œuvre
  // cachée ne doit jamais être éditée à l'aveugle.
  $effect(() => {
    query
    view
    artist
    selectedTypes.size
    selectedMovements.size
    selectedTags.size
    favoritesOnly
    sourceFolder
    untrack(() => selectedIds.clear())
  })

  // Une œuvre qui quitte la grille (filtre, édition, suppression) quitte aussi
  // la sélection ; un simple changement de tri ne la touche pas.
  $effect(() => {
    const visible = new Set(gridImages.map((image) => image.id))
    untrack(() => {
      for (const id of [...selectedIds]) {
        if (!visible.has(id)) {
          selectedIds.delete(id)
        }
      }
    })
  })

  // Quitter la sélection abandonne la saisie en cours : une valeur tapée mais
  // jamais appliquée ne doit pas resurgir à la sélection suivante.
  $effect(() => {
    if (selectedIds.size > 0) {
      return
    }
    untrack(() => {
      bulkTag = ''
      bulkArtist = ''
      bulkType = ''
      bulkMovement = ''
      clearBulkFailure()
    })
  })

  function toggleSelection(id: string): void {
    if (selectedIds.has(id)) {
      selectedIds.delete(id)
    } else {
      selectedIds.add(id)
    }
  }

  function clearSelection(): void {
    if (selectedIds.size > 0) {
      selectedIds.clear()
    }
  }

  function clearBulkFailure(): void {
    bulkFailure = null
    bulkFailedIds.clear()
    bulkRenameNotices = []
    lastBulkAction = null
  }

  // Entrée applique l'action du champ, Échap l'abandonne sans toucher à la
  // sélection : même contrat que les champs du panneau. Un second Échap, le
  // champ désormais vide, quitte la sélection.
  function bulkKeydown(
    event: KeyboardEvent,
    clear: () => void,
    apply: () => void
  ): void {
    const target = event.currentTarget
    const hasValue =
      target instanceof HTMLInputElement && target.value.trim() !== ''
    const action = bulkKeyAction(event.key, hasValue)
    if (action === 'apply') {
      event.preventDefault()
      apply()
    } else if (action === 'clear-field') {
      event.preventDefault()
      event.stopPropagation()
      clear()
    } else if (action === 'clear-selection') {
      event.preventDefault()
      clearSelection()
    }
  }

  async function applyBulk(id: string, action: BulkAction): Promise<void> {
    // Le favori passe par son propre canal, sans relire ni réécrire les autres
    // métadonnées ; une œuvre déjà dans l'état demandé n'est pas réécrite.
    if (action.kind === 'favorite') {
      if (isFavorite(id) === action.favorite) {
        return
      }
      await persistFavorite(id, action.favorite)
      return
    }
    const current = await window.api.readMetadata(id)
    const changes = bulkChanges(current, action)
    if (!changes) {
      return
    }
    const result = await window.api.writeMetadata(id, changes)
    if (result.renameError) {
      bulkRenameNotices = [...bulkRenameNotices, result.renameError]
    }
    if (result.id !== id) {
      renameImage(id, result)
    } else {
      metadata.set(id, result.metadata)
    }
  }

  // Une action de masse réussit œuvre par œuvre : les succès sont acquis, seuls
  // les échecs restent dans la sélection et peuvent être réessayés.
  async function runBulk(
    action: BulkAction,
    ids: string[] = [...selectedIds],
    total: number = ids.length
  ): Promise<void> {
    if (bulkBusy || ids.length === 0) {
      return
    }
    bulkBusy = true
    bulkFailure = null
    bulkRenameNotices = []
    bulkFailedIds.clear()
    lastBulkAction = action
    try {
      const results = await Promise.allSettled(ids.map((id) => applyBulk(id, action)))
      const failed: string[] = []
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          failed.push(ids[index])
          console.error(`Édition de masse échouée : ${ids[index]}`, result.reason)
        }
      })
      if (failed.length > 0) {
        for (const id of failed) {
          bulkFailedIds.add(id)
        }
        bulkFailure = { failed: failed.length, total }
      } else {
        lastBulkAction = null
      }
    } finally {
      bulkBusy = false
    }
  }

  function retryBulk(): void {
    if (lastBulkAction && bulkFailedIds.size > 0) {
      const total = bulkFailure?.total ?? bulkFailedIds.size
      void runBulk(lastBulkAction, [...bulkFailedIds], total)
    }
  }

  function onWindowKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || viewerIndex !== null || selectedIds.size === 0) {
      return
    }
    const target = event.target
    if (
      target instanceof HTMLElement &&
      target.closest('input, textarea, select, [contenteditable="true"]')
    ) {
      return
    }
    event.preventDefault()
    clearSelection()
  }

  function viewportRect(): Rect {
    return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  }

  // La vignette de sortie est cherchée dans la vue montée : grille ou timeline,
  // jamais montée en cache pour les besoins de la mesure.
  function findThumbnailRect(id: string): Rect | null {
    const element = document.querySelector<HTMLElement>(
      `[data-artwork-id="${CSS.escape(id)}"]`
    )
    return element ? rectOfElement(element) : null
  }

  function openViewer(
    source: 'grid' | 'timeline',
    index: number,
    element: HTMLElement
  ): void {
    const token = ++transitionToken
    transition = null
    viewerSource = source
    viewerImages = [...(source === 'timeline' ? timeline.images : gridImages)]
    trigger = element
    viewerIndex = index

    const entryImage = viewerImages[index]
    if (!entryImage || prefersReducedMotion()) {
      return
    }
    const from = rectOfElement(element)
    if (!(from.width > 0) || !(from.height > 0)) {
      return
    }

    // Le ghost apparaît tout de suite à la place de la vignette, pendant que
    // la cible se mesure sur l'œuvre montée : pas de frame vide.
    const pending: TransitionState = {
      image: entryImage,
      from,
      to: null,
      mode: 'move',
      direction: 'enter'
    }
    transition = pending
    void measureEntry(token, pending, entryImage)
  }

  async function measureEntry(
    token: number,
    pending: TransitionState,
    entryImage: ImageEntry
  ): Promise<void> {
    await tick()
    // Une nouvelle action a pu prendre la main entre-temps.
    if (token !== transitionToken || viewerIndex === null || transition !== pending) {
      return
    }

    const artwork = document.querySelector<HTMLImageElement>('.viewer .artwork')
    const fallbackRatio =
      entryImage.width > 0 && entryImage.height > 0
        ? entryImage.width / entryImage.height
        : 0
    const to = artwork ? displayedRectOf(artwork, fallbackRatio) : null
    if (token !== transitionToken || transition !== pending) {
      return
    }
    if (!to || !(to.width > 0) || !(to.height > 0)) {
      // Mesure impossible : on ouvre sans animation, sans jamais bloquer.
      transition = null
      return
    }
    transition = { ...pending, to }
  }

  function closeViewer(payload: { rect: Rect | null; image: ImageEntry }): void {
    // Une transition déjà en vol ignore toute nouvelle sortie : Échap pendant
    // l'entrée ou pendant la sortie est sans effet.
    if (transition) {
      return
    }

    if (prefersReducedMotion() || !payload.rect) {
      ++transitionToken
      viewerIndex = null
      void restoreFocus()
      return
    }

    // La visionneuse reste montée mais s'efface : la grille redevient visible
    // sous le ghost, qui vise la vignette réelle, et reste inerte jusqu'au
    // démontage.
    ++transitionToken
    const thumb = findThumbnailRect(payload.image.id)
    const plan = resolveExitTarget(payload.rect, thumb, viewportRect())
    transition = {
      image: payload.image,
      from: payload.rect,
      to: plan.to,
      mode: plan.mode,
      direction: 'exit'
    }
  }

  async function restoreFocus(): Promise<void> {
    // Le temps que la visionneuse libère la vue, sinon le focus est refusé.
    await tick()
    trigger?.focus()
    trigger = null
  }

  function finishTransition(finished: TransitionState): void {
    if (transition !== finished) {
      return
    }
    transition = null
    if (finished.direction === 'exit') {
      viewerIndex = null
      void restoreFocus()
    }
  }

  function rememberPersisted(id: string, favorite: boolean): void {
    if (favorite) {
      persisted.add(id)
    } else {
      persisted.delete(id)
    }
  }

  function resetLibrary(): void {
    query = ''
    sort = 'addedAt'
    artist = null
    selectedTypes.clear()
    selectedMovements.clear()
    selectedTags.clear()
    favoritesOnly = false
    randomRanks = null
    clearSelection()
    clearBulkFailure()
  }

  // Rechoisir « aléatoire » re-tire ; tout le reste conserve les rangs déjà
  // tirés, pour qu'une frappe ou un filtre ne déplace pas les œuvres.
  function chooseSort(next: SortKey): void {
    sort = next
    randomRanks = next === 'random' ? drawRanks(images) : null
  }

  function toggleIn(set: SvelteSet<string>, value: string): void {
    if (set.has(value)) {
      set.delete(value)
    } else {
      set.add(value)
    }
  }

  function toggleArtist(value: string): void {
    artist = artist === value ? null : value
  }

  function clearFilter(category: 'artist' | 'types' | 'movements' | 'tags'): void {
    if (category === 'artist') {
      artist = null
    } else if (category === 'types') {
      selectedTypes.clear()
    } else if (category === 'movements') {
      selectedMovements.clear()
    } else {
      selectedTags.clear()
    }
  }

  async function loadMetadata(): Promise<void> {
    const catalog = await window.api.listMetadata()
    metadata.clear()
    for (const [id, entry] of Object.entries(catalog)) {
      metadata.set(id, entry)
    }
  }

  function dismissFailure(): void {
    if (failureTimer) {
      clearTimeout(failureTimer)
      failureTimer = null
    }
    writeFailure = null
  }

  function reportFailure(id: string, favorite: boolean): void {
    if (failureTimer) {
      clearTimeout(failureTimer)
    }
    writeFailure = { id, favorite }
    failureTimer = setTimeout(dismissFailure, 8000)
  }

  function applyFavorite(id: string, favorite: boolean): void {
    if (favorite) {
      favorites.add(id)
    } else {
      favorites.delete(id)
    }
  }

  function isFavorite(id: string | undefined): boolean {
    return id !== undefined && favorites.has(id)
  }

  // Écriture optimiste sérialisée par œuvre : le cœur change tout de suite, et
  // seule la dernière intention fait foi. Le même chemin sert au clic isolé et
  // à la bascule de masse, pour que les deux se protègent mutuellement.
  async function persistFavorite(id: string, favorite: boolean): Promise<void> {
    const token = (intents.get(id) ?? 0) + 1
    intents.set(id, token)
    pending.add(id)
    applyFavorite(id, favorite)
    if (writeFailure?.id === id) {
      dismissFailure()
    }

    try {
      await writer.set(id, favorite)
      if (intents.get(id) === token) {
        pending.delete(id)
      }
    } catch (cause) {
      if (intents.get(id) !== token) {
        return
      }
      pending.delete(id)
      applyFavorite(id, persisted.has(id))
      throw cause
    }
  }

  // Le renommage change l'identifiant dérivé du chemin : la grille, les
  // favoris et l'éventuelle erreur affichée doivent suivre la même œuvre.
  function renameImage(oldId: string, result: MetadataWriteResult): void {
    const found = images.find((entry) => entry.id === oldId)
    if (!found) {
      return
    }
    images = images.map((entry) =>
      entry.id === oldId
        ? {
            ...entry,
            id: result.id,
            name: result.name,
            thumbUrl: `thumb://${result.id}`,
            fullUrl: `image://${result.id}`
          }
        : entry
    )
    viewerImages = viewerImages.map((entry) =>
      entry.id === oldId
        ? {
            ...entry,
            id: result.id,
            name: result.name,
            thumbUrl: `thumb://${result.id}`,
            fullUrl: `image://${result.id}`
          }
        : entry
    )
    // Le fichier vient d'être relu : l'entrée du catalogue suit le nouvel id.
    metadata.delete(oldId)
    metadata.set(result.id, result.metadata)
    if (favorites.delete(oldId)) {
      favorites.add(result.id)
    }
    // Le tirage aléatoire est figé : un renommage ne doit pas envoyer l'œuvre
    // en fin de grille faute de rang.
    const rank = randomRanks?.get(oldId)
    if (randomRanks && rank !== undefined) {
      const next = new Map(randomRanks)
      next.delete(oldId)
      next.set(result.id, rank)
      randomRanks = next
    }
    if (persisted.delete(oldId)) {
      persisted.add(result.id)
    }
    if (writeFailure?.id === oldId) {
      writeFailure = { ...writeFailure, id: result.id }
    }
    if (selectedIds.delete(oldId)) {
      selectedIds.add(result.id)
    }
  }

  // Un renommage externe change l'identifiant sans changer l'œuvre : la grille,
  // la visionneuse, les favoris et le tirage aléatoire suivent le nouveau.
  function moveImage(from: string, to: string, entry: ImageEntry | undefined): void {
    if (from === to) {
      return
    }
    const replace = (image: ImageEntry): ImageEntry => {
      if (image.id !== from) {
        return image
      }
      if (!entry) {
        return {
          ...image,
          id: to,
          thumbUrl: `thumb://${to}`,
          fullUrl: `image://${to}`
        }
      }
      return keepKnownDimensions(entry, image)
    }
    images = images.map(replace)
    viewerImages = viewerImages.map(replace)
    const cached = metadata.get(from)
    if (cached) {
      metadata.set(to, cached)
      metadata.delete(from)
    }
    if (favorites.delete(from)) {
      favorites.add(to)
    }
    const rank = randomRanks?.get(from)
    if (randomRanks && rank !== undefined) {
      const next = new Map(randomRanks)
      next.delete(from)
      next.set(to, rank)
      randomRanks = next
    }
    if (persisted.delete(from)) {
      persisted.add(to)
    }
    if (writeFailure?.id === from) {
      writeFailure = { ...writeFailure, id: to }
    }
    if (selectedIds.delete(from)) {
      selectedIds.add(to)
    }
  }

  function removeImage(id: string): void {
    images = images.filter((entry) => entry.id !== id)
    metadata.delete(id)
    favorites.delete(id)
    persisted.delete(id)
    selectedIds.delete(id)
    bulkFailedIds.delete(id)
    if (randomRanks?.has(id)) {
      const next = new Map(randomRanks)
      next.delete(id)
      randomRanks = next
    }
    if (writeFailure?.id === id) {
      dismissFailure()
    }

    const index = viewerImages.findIndex((entry) => entry.id === id)
    if (index === -1) {
      return
    }
    const currentId = viewerIndex === null ? undefined : viewerImages[viewerIndex]?.id
    viewerImages = viewerImages.filter((entry) => entry.id !== id)
    if (currentId === id) {
      // L'œuvre ouverte a disparu : retour à la vue d'origine, sans erreur.
      transition = null
      ++transitionToken
      viewerIndex = null
      void restoreFocus()
    } else if (viewerIndex !== null && index < viewerIndex) {
      viewerIndex -= 1
    }
  }

  function applyLibraryUpdate(update: LibraryUpdate): void {
    if (update.folder !== sourceFolder) {
      return
    }
    const byId = new Map(update.upserted.map((entry) => [entry.id, entry]))
    for (const move of update.moved) {
      moveImage(move.from, move.to, byId.get(move.to))
    }
    for (const entry of update.upserted) {
      const existing = images.find((image) => image.id === entry.id)
      const next = keepKnownDimensions(entry, existing)
      if (existing) {
        images = images.map((image) => (image.id === next.id ? next : image))
      } else {
        images = [...images, next]
      }
      // La série ouverte est figée : un ajout ne s'y invite pas.
      if (viewerImages.some((image) => image.id === next.id)) {
        viewerImages = viewerImages.map((image) =>
          image.id === next.id ? next : image
        )
      }
    }
    for (const id of update.removed) {
      removeImage(id)
    }
  }

  function toggleFavorite(id: string): void {
    setFavorite(id, !isFavorite(id))
  }

  // Écriture optimiste, sérialisée par œuvre : le cœur change tout de suite,
  // et seule la dernière intention fait foi en cas de clics rapides.
  function setFavorite(id: string, favorite: boolean): void {
    void persistFavorite(id, favorite).catch((cause) => {
      console.error(`Favori non écrit : ${id}`, cause)
      reportFailure(id, favorite)
    })
  }

  function retryFavorite(): void {
    const failure = writeFailure
    if (failure) {
      setFavorite(failure.id, failure.favorite)
    }
  }

  // Le fichier gagne sur le cache, sauf pendant une écriture en vol : la
  // réponse, lue avant la bascule, ne doit pas défaire le clic.
  function syncFavoriteFromFile(id: string, favorite: boolean): void {
    if (pending.has(id)) {
      return
    }
    rememberPersisted(id, favorite)
    applyFavorite(id, favorite)
    // Le fichier porte désormais la valeur qui avait échoué : la mention n'a
    // plus de raison d'attendre un réessai.
    if (writeFailure?.id === id && writeFailure.favorite === favorite) {
      dismissFailure()
    }
  }

  async function loadFavorites(): Promise<void> {
    const ids = await window.api.listFavorites()
    favorites.clear()
    persisted.clear()
    for (const id of ids) {
      favorites.add(id)
      persisted.add(id)
    }
  }

  // Le cache des favoris peut être en retard sur les fichiers, notamment après
  // un préchauffage qui n'a pas rediffusé son catalogue. Les métadonnées lues
  // font foi et complètent le cache au démarrage.
  function syncFavoritesFromCatalog(): void {
    for (const [id, entry] of metadata) {
      if (pending.has(id)) {
        continue
      }
      rememberPersisted(id, entry.favorite)
      applyFavorite(id, entry.favorite)
    }
  }

  async function initialize(): Promise<void> {
    try {
      const settings = await window.api.getSettings()
      sourceFolder = settings.sourceFolder
      if (sourceFolder) {
        images = await window.api.listImages()
        try {
          await loadMetadata()
        } catch (cause) {
          // Catalogue indisponible : la grille reste utilisable, le préchauffage
          // le remplira par événements.
          console.error('Catalogue illisible', cause)
        }
        try {
          await loadFavorites()
          syncFavoritesFromCatalog()
        } catch (cause) {
          // Cache indisponible : les cœurs manqueront au démarrage, mais les
          // fichiers restent lisibles et la lecture du panneau les corrigera.
          console.error('Favoris illisibles', cause)
        }
      }
    } catch (cause) {
      console.error('Chargement initial impossible', cause)
      // Sans dossier exploitable, on revient à l'accueil : c'est le seul
      // chemin vers le sélecteur de dossier.
      sourceFolder = null
      images = []
      error = 'Impossible de lire le dossier des œuvres.'
    } finally {
      // Sans cela, une erreur laisserait l'écran « Chargement… » pour toujours.
      loading = false
    }
  }

  onMount(() => {
    const unsubscribeCatalog = window.api.onCatalogUpdated((update) => {
      // Un lot de l'ancien dossier ne doit jamais entrer dans la nouvelle
      // collection, même si les identifiants relatifs se ressemblent.
      if (update.folder !== sourceFolder) {
        return
      }
      for (const entry of update.entries) {
        metadata.set(entry.id, entry.metadata)
        // Une modification externe de `Marked` doit atteindre le cœur de la
        // grille, pas seulement le panneau ; la garde des écritures en vol
        // évite d'écraser une bascule que l'utilisateur vient de faire.
        syncFavoriteFromFile(entry.id, entry.metadata.favorite)
      }
    })
    const unsubscribeLibrary = window.api.onLibraryUpdated(applyLibraryUpdate)
    window.addEventListener('keydown', onWindowKeydown)
    void initialize()
    return () => {
      unsubscribeCatalog()
      unsubscribeLibrary()
      window.removeEventListener('keydown', onWindowKeydown)
    }
  })

  async function chooseFolder(): Promise<void> {
    try {
      const result = await window.api.chooseFolder()
      if (result.cancelled) {
        return
      }
      error = null
      dismissFailure()
      resetLibrary()
      sourceFolder = result.folder
      images = result.images
      try {
        await loadMetadata()
      } catch (cause) {
        console.error('Catalogue illisible', cause)
      }
      try {
        await loadFavorites()
        syncFavoritesFromCatalog()
      } catch (cause) {
        console.error('Favoris illisibles', cause)
      }
    } catch (cause) {
      console.error('Choix du dossier impossible', cause)
      error = 'Impossible de lire ce dossier. Vérifiez ses permissions.'
    }
  }
</script>

{#if loading}
  <div class="state">Chargement…</div>
{:else if !sourceFolder}
  <Welcome {chooseFolder} />
  {#if error}
    <p class="banner" role="alert">{error}</p>
  {/if}
{:else}
  {#if error}
    <p class="banner" role="alert">{error}</p>
  {/if}
  <!-- La vue reste montée pour conserver le défilement, mais elle est inerte
       tant que la visionneuse est ouverte : ni tabulation ni clic ne doivent
       l'atteindre par-dessous. -->
  <div class="library" inert={viewerIndex !== null}>
    <nav class="topbar" aria-label="Vues">
      <button
        type="button"
        class:active={view === 'grid'}
        aria-current={view === 'grid' ? 'page' : undefined}
        onclick={() => (view = 'grid')}
      >
        Galerie
      </button>
      <button
        type="button"
        class:active={view === 'timeline'}
        aria-current={view === 'timeline' ? 'page' : undefined}
        onclick={() => (view = 'timeline')}
      >
        Timeline
      </button>
    </nav>

    <LibraryBar
      {query}
      {sort}
      showSort={view === 'grid'}
      {filters}
      {counts}
      onquery={(value) => (query = value)}
      onsort={chooseSort}
      onartist={toggleArtist}
      ontype={(value) => toggleIn(selectedTypes, value)}
      onmovement={(value) => toggleIn(selectedMovements, value)}
      ontag={(value) => toggleIn(selectedTags, value)}
      onclear={clearFilter}
      onfavoritesonly={() => (favoritesOnly = !favoritesOnly)}
    />
    <ActiveChips {chips} />

    {#if view === 'grid'}
      <MasonryGrid
        images={gridImages}
        {metadata}
        {favorites}
        selected={selectedIds}
        {emptyLabel}
        onopen={(index, element) => openViewer('grid', index, element)}
        onfavoritetoggle={toggleFavorite}
        onselecttoggle={toggleSelection}
      />
    {:else}
      <Timeline
        months={timeline.months}
        {emptyLabel}
        onopen={(index, element) => openViewer('timeline', index, element)}
      />
    {/if}

    {#if selectedIds.size > 0 && viewerIndex === null}
      <div class="bulkbar" role="toolbar" aria-label="Actions sur la sélection">
        <span class="bulk-count"
          >{selectedIds.size} œuvre{selectedIds.size > 1 ? 's' : ''}</span
        >
        <span class="bulk-favorite">
          <span>Coup de cœur</span>
          <button
            type="button"
            class="favorite-toggle"
            class:favorite={bulkAllFavorites}
            aria-pressed={bulkAllFavorites}
            aria-label={bulkAllFavorites
              ? 'Retirer les œuvres sélectionnées des favoris'
              : 'Ajouter les œuvres sélectionnées aux favoris'}
            disabled={bulkBusy}
            onclick={() =>
              void runBulk({ kind: 'favorite', favorite: !bulkAllFavorites })}
          >
            <Heart size={16} filled={bulkAllFavorites} />
          </button>
        </span>
        <span class="bulk-field">
          <input
            type="text"
            aria-label="Tag à ajouter ou retirer"
            placeholder="Tag"
            list="bulk-tag-options"
            bind:value={bulkTag}
            disabled={bulkBusy}
            onkeydown={(event) =>
              bulkKeydown(
                event,
                () => (bulkTag = ''),
                () => void runBulk({ kind: 'tag-add', value: bulkTag })
              )}
          />
          <button
            type="button"
            disabled={bulkBusy}
            onclick={() => void runBulk({ kind: 'tag-add', value: bulkTag })}
          >
            Ajouter
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onclick={() => void runBulk({ kind: 'tag-remove', value: bulkTag })}
          >
            Retirer
          </button>
        </span>
        <span class="bulk-field">
          <input
            type="text"
            aria-label="Artiste à définir"
            placeholder="Artiste"
            list="bulk-artist-options"
            bind:value={bulkArtist}
            disabled={bulkBusy}
            onkeydown={(event) =>
              bulkKeydown(
                event,
                () => (bulkArtist = ''),
                () => void runBulk({ kind: 'artist', value: bulkArtist })
              )}
          />
          <button
            type="button"
            disabled={bulkBusy}
            onclick={() => void runBulk({ kind: 'artist', value: bulkArtist })}
          >
            Définir
          </button>
        </span>
        <span class="bulk-field">
          <input
            type="text"
            aria-label="Type à ajouter"
            placeholder="Type"
            list="bulk-type-options"
            bind:value={bulkType}
            disabled={bulkBusy}
            onkeydown={(event) =>
              bulkKeydown(
                event,
                () => (bulkType = ''),
                () => void runBulk({ kind: 'type-add', value: bulkType })
              )}
          />
          <button
            type="button"
            disabled={bulkBusy}
            onclick={() => void runBulk({ kind: 'type-add', value: bulkType })}
          >
            Ajouter
          </button>
        </span>
        <span class="bulk-field">
          <input
            type="text"
            aria-label="Mouvement à ajouter"
            placeholder="Mouvement"
            list="bulk-movement-options"
            bind:value={bulkMovement}
            disabled={bulkBusy}
            onkeydown={(event) =>
              bulkKeydown(
                event,
                () => (bulkMovement = ''),
                () => void runBulk({ kind: 'movement-add', value: bulkMovement })
              )}
          />
          <button
            type="button"
            disabled={bulkBusy}
            onclick={() => void runBulk({ kind: 'movement-add', value: bulkMovement })}
          >
            Ajouter
          </button>
        </span>
        {#if bulkFailure}
          <p class="bulk-error" role="alert">
            {bulkFailure.failed} œuvre{bulkFailure.failed > 1 ? 's' : ''} sur
            {bulkFailure.total} n'ont pas été écrites.
            <button type="button" onclick={retryBulk} disabled={bulkBusy}>Réessayer</button>
          </p>
        {/if}
        {#if bulkRenameNotices.length > 0}
          <p class="bulk-error" role="status">
            Métadonnées écrites, nom inchangé : {bulkRenameNotices.join(' ; ')}
          </p>
        {/if}
        <span class="bulk-hint">esc pour désélectionner</span>
        <datalist id="bulk-tag-options">
          {#each bulkSuggestions.tags as option}
            <option value={option}></option>
          {/each}
        </datalist>
        <datalist id="bulk-artist-options">
          {#each bulkSuggestions.artists as option}
            <option value={option}></option>
          {/each}
        </datalist>
        <datalist id="bulk-type-options">
          {#each bulkSuggestions.types as option}
            <option value={option}></option>
          {/each}
        </datalist>
        <datalist id="bulk-movement-options">
          {#each bulkSuggestions.movements as option}
            <option value={option}></option>
          {/each}
        </datalist>
      </div>
    {/if}
  </div>
  {#if viewerIndex !== null}
    <FullscreenViewer
      images={viewerImages}
      {favorites}
      catalog={metadata}
      index={viewerIndex}
      showAddedPeriod={viewerSource === 'timeline'}
      transitioning={transition?.direction === 'enter'}
      exiting={transition?.direction === 'exit'}
      onfavoritetoggle={toggleFavorite}
      onfavoriteread={syncFavoriteFromFile}
      onidentitychange={renameImage}
      oncurrentchange={(index) => (viewerIndex = index)}
      onclose={closeViewer}
    />
  {/if}
  {#if transition}
    {@const current = transition}
    <ViewerTransition
      image={current.image}
      from={current.from}
      to={current.to}
      mode={current.mode}
      onfinished={() => finishTransition(current)}
    />
  {/if}
{/if}

{#if writeFailure}
  <button
    type="button"
    class="write-failure"
    aria-live="polite"
    title="Réessayer l’enregistrement"
    onclick={retryFavorite}
  >
    non enregistré
  </button>
{/if}

<style>
  .library {
    /* La barre d'action flotte au-dessus du papier : sa hauteur reste réservée
       pour qu'aucune œuvre ne passe dessous quand elle apparaît. */
    padding-bottom: 64px;
  }

  .bulkbar {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 4;
    display: flex;
    flex-wrap: wrap;
    gap: 10px 18px;
    align-items: center;
    padding: 8px 24px;
    background: var(--paper);
    border-top: 1px solid rgb(58 54 48 / 12%);
  }

  .bulk-count {
    color: var(--ink);
    font-family: var(--serif);
    font-size: 13px;
  }

  .bulk-favorite {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    color: var(--ink);
    font-size: 12px;
  }

  .bulk-favorite .favorite-toggle {
    display: inline-flex;
    width: 24px;
    height: 24px;
    align-items: center;
    justify-content: center;
    padding: 0;
    color: rgb(58 54 48 / 40%);
    background: none;
    border: 0;
    border-radius: 50%;
  }

  .bulk-favorite .favorite-toggle.favorite {
    color: rgb(58 54 48 / 35%);
  }

  .bulk-favorite .favorite-toggle:hover:not(:disabled) {
    color: var(--ink);
  }

  .bulk-favorite .favorite-toggle:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 1px;
  }

  .bulk-field {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }

  .bulk-field input {
    width: 108px;
    padding: 3px 6px;
    color: var(--ink);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 1px solid rgb(58 54 48 / 28%);
  }

  .bulk-field input:focus-visible,
  .bulkbar button:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .bulkbar button {
    padding: 2px 4px;
    color: var(--muted);
    font-family: inherit;
    font-size: 11px;
    letter-spacing: 0.04em;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .bulkbar button:hover:not(:disabled) {
    color: var(--ink);
  }

  .bulkbar button:disabled,
  .bulk-field input:disabled {
    opacity: 0.45;
    cursor: default;
  }

  .bulk-hint {
    margin-left: auto;
    color: var(--muted);
    font-size: 11px;
    letter-spacing: 0.03em;
  }

  .bulk-error {
    flex-basis: 100%;
    margin: 0;
    color: var(--muted);
    font-size: 11px;
  }

  .bulk-error button {
    margin-left: 6px;
    color: var(--ink);
    text-decoration: underline;
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    justify-content: flex-end;
    gap: 18px;
    padding: 14px 32px 6px;
    background: var(--paper);
  }

  .topbar button {
    padding: 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    letter-spacing: 0.08em;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .topbar button:hover,
  .topbar button.active {
    color: var(--ink);
  }

  .topbar button:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .banner {
    position: fixed;
    top: 0;
    right: 0;
    left: 0;
    z-index: 3;
    margin: 0;
    padding: 10px 16px;
    font-size: 13px;
    text-align: center;
    background: var(--thumb-bg);
    border-bottom: 1px solid rgb(58 54 48 / 12%);
  }

  /* Seule exception au silence : l'échec d'écriture, identique en grille et en
     plein écran. Discret, cliquable pour réessayer, jamais modal. */
  .write-failure {
    position: fixed;
    bottom: 12px;
    left: 50%;
    z-index: 10;
    padding: 4px 8px;
    color: rgb(58 54 48 / 45%);
    font-size: 11px;
    background: none;
    border: 0;
    cursor: pointer;
    transform: translateX(-50%);
  }

  .write-failure:hover {
    color: var(--ink);
  }

  .write-failure:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }
</style>
