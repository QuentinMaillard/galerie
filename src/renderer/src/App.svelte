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
  import { screen } from './screenTransition'
  import { displayedRectOf, rectOfElement, resolveExitTarget } from './viewer/transition'
  import type { Rect } from './viewer/transition'
  import LibraryBar from './LibraryBar.svelte'
  import VaultMenu from './VaultMenu.svelte'
  import ActiveChips from './ActiveChips.svelte'
  import ShortcutSheet from './ShortcutSheet.svelte'
  import SettingsSheet from './settings/SettingsSheet.svelte'
  import FieldInvite from './settings/FieldInvite.svelte'
  import { shortcutModifier } from './shortcuts'
  import { DEFAULT_VAULT_SETTINGS } from '../../shared/settings'
  import type { VaultSettings } from '../../shared/settings'
  import { buildTimeline } from './timeline/grouping'
  import { bulkChanges } from './library/bulkEdit'
  import type { BulkAction } from './library/bulkEdit'
  import { bulkKeyAction } from './library/bulkKeys'
  import { FavoriteWriter } from './favorites/favoriteWriter'
  import { countVocabulary } from './library/counts'
  import {
    cloneFieldSchema,
    defaultFieldSchema,
    detectUnknownPrefixes
  } from '../../shared/fields'
  import type { FieldRename, FieldSchema } from '../../shared/fields'
  import { buildFolderOptions, folderBreadcrumb } from './library/folders'
  import type { FolderOption } from './library/folders'
  import { MOVEMENT_OPTIONS, TYPE_OPTIONS, mergeOptions } from './editing/artOptions'
  import { hasActiveFilters, visibleFilters } from './library/filters'
  import type { Filters } from './library/filters'
  import { drawRanks } from './library/random'
  import { keepKnownDimensions } from './library/imageEntries'
  import { rekeyEntry, rekeyIdCollections, rekeyRanks } from './library/rekey'
  import { filterImages, selectImages } from './library/select'
  import type { SortKey } from './library/sort'
  import type {
    ImageEntry,
    ImageMetadata,
    LibraryReload,
    LibraryUpdate,
    MetadataWriteResult,
    Vault,
    VaultAvailability
  } from '../../shared/types'

  let loading = $state(true)
  let vaults = $state<Vault[]>([])
  let vault = $state<Vault | null>(null)
  // Chemin du coffre dont le dossier a disparu au lancement : l'accueil le
  // signale et propose de réessayer.
  let missingVaultPath = $state<string | null>(null)
  // Dossier du coffre ouvert devenu inaccessible pendant la contemplation.
  let vaultMissing = $state(false)
  let pendingVault = $state<{ path: string; name: string } | null>(null)
  let vaultBusy = $state(false)
  // Le titre du coffre se corrige sur place : même geste qu'une étiquette,
  // sans fenêtre ni détour par le panneau des coffres.
  let renamingVaultTitle = $state(false)
  let vaultTitleDraft = $state('')
  let vaultTitleInput = $state<HTMLInputElement | null>(null)
  const sourceFolder = $derived(vault?.path ?? null)
  let images = $state<ImageEntry[]>([])
  let metadata = $state(new SvelteMap<string, ImageMetadata>())
  let view = $state<'grid' | 'timeline'>('grid')
  let shortcutSheetOpen = $state(false)
  // Réglages du coffre : préférences d'affichage, jamais une donnée de l'œuvre.
  // Ils ne changent qu'à l'enregistrement explicite de la feuille.
  let settingsOpen = $state(false)
  let settings = $state<VaultSettings>({ ...DEFAULT_VAULT_SETTINGS })
  // Schéma des champs du coffre : noms, types et visibilités. Les valeurs,
  // elles, restent dans les fichiers.
  let fieldSchema = $state<FieldSchema>(defaultFieldSchema())
  // Faux tant que le schéma du coffre ouvert n'a pas été lu : l'invite de
  // première ouverture ne doit pas apparaître sur les valeurs par défaut.
  let fieldSchemaReady = $state(false)
  // Chaque changement de schéma reçoit un numéro : une réponse tardive ne doit
  // jamais écraser un changement plus récent déjà appliqué à l'écran.
  let fieldSchemaRevision = 0
  let settingsError = $state<string | null>(null)
  let cacheState = $state<'idle' | 'working' | 'done' | 'failed'>('idle')
  let viewerIndex = $state<number | null>(null)
  // La visionneuse suit l'ordre de la vue qui l'a ouverte : grille ou timeline.
  let viewerSource = $state<'grid' | 'timeline'>('grid')
  // Copie figée à l'ouverture : aucune œuvre ne doit s'évaporer sous le regard
  // parce qu'un filtre ou une édition a changé la sélection.
  let viewerImages = $state<ImageEntry[]>([])
  // Version appliquée à toutes les URL de vignette : incrémentée après une
  // reconstruction du cache, elle survit aux mises à jour de la bibliothèque.
  let thumbnailVersion = $state(0)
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
  let folder = $state<string | null>(null)
  let selectedTypes = $state(new SvelteSet<string>())
  let selectedMovements = $state(new SvelteSet<string>())
  let selectedTags = $state(new SvelteSet<string>())
  let favoritesOnly = $state(false)
  // Suggestions de dossier ignorées pendant la session : aucune trace dans le
  // fichier, et la proposition disparaît jusqu'au prochain lancement.
  let dismissedSuggestions = $state(new SvelteSet<string>())
  let randomRanks = $state<Map<string, number> | null>(null)
  // Une mention d'échec ne doit jamais rester à vie : elle s'efface dès qu'une
  // écriture du même fichier réussit, et au bout de huit secondes sinon.
  let failureTimer: ReturnType<typeof setTimeout> | null = null
  const persisted = new Set<string>()
  // Numéro du dernier clic par œuvre : une réponse périmée ne peut ni écraser
  // l'état courant ni afficher une erreur fantôme.
  const intents = new Map<string, number>()
  const pending = new Set<string>()
  // Chaque coffre a son écrivain : une bascule lancée avant un changement de
  // coffre ne peut pas atteindre un fichier homonyme du nouveau coffre.
  function createWriter(vaultPath: string): FavoriteWriter {
    return new FavoriteWriter(
      (id, favorite) => window.api.setFavorite(vaultPath, id, favorite),
      (id, favorite) => {
        if (sourceFolder !== vaultPath) {
          return
        }
        rememberPersisted(id, favorite)
        // Une écriture réussie efface la mention d'échec qui concernait la même
        // œuvre, même si le réessai a été déclenché autrement que par le clic.
        if (writeFailure?.id === id) {
          dismissFailure()
        }
      }
    )
  }
  let writer = createWriter('')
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
    folder,
    types: [...selectedTypes],
    movements: [...selectedMovements],
    tags: [...selectedTags],
    favoritesOnly
  })
  const context = $derived({ metadata, favorites })
  const counts = $derived(countVocabulary(images, metadata))
  // Menus de filtre encore pertinents : un champ masqué ou supprimé disparaît
  // aussi du haut de la galerie.
  const filterVisibility = $derived(visibleFilters(fieldSchema))
  // Masquer un champ abandonne son filtre en cours : la grille ne doit pas
  // rester contrainte par un menu devenu invisible, sans moyen de l'effacer.
  $effect(() => {
    if (!filterVisibility.artist) artist = null
    if (!filterVisibility.types && selectedTypes.size > 0) selectedTypes.clear()
    if (!filterVisibility.movements && selectedMovements.size > 0) selectedMovements.clear()
    if (!filterVisibility.favorites) favoritesOnly = false
  })
  // Préfixes inconnus repérés dans les tags : proposés à la conversion, jamais
  // adoptés d'office.
  const detectedPrefixes = $derived(
    detectUnknownPrefixes(
      fieldSchema,
      [...metadata.values()].flatMap((entry) => entry.tags)
    )
  )
  // L'invite de première ouverture ne s'affiche que s'il y a quelque chose à
  // convertir : sans préfixe détecté, elle n'aurait aucune décision à prendre.
  const showFieldInvite = $derived(
    vault !== null &&
      fieldSchemaReady &&
      !fieldSchema.firstOpenDone &&
      detectedPrefixes.length > 0
  )
  // Une ouverture où aucun préfixe n'est détecté n'a aucune question à poser :
  // le drapeau est posé pour que l'invite ne surgisse pas plus tard, après un
  // tag ajouté à la main. Le catalogue est considéré complet quand chaque image
  // a son entrée ; aucun fichier n'est relu pour autant.
  $effect(() => {
    if (!vault || !fieldSchemaReady || fieldSchema.firstOpenDone) return
    if (images.length === 0 || metadata.size < images.length) return
    if (detectedPrefixes.length > 0) return
    void applyFieldSchema({ ...fieldSchema, firstOpenDone: true }, false)
  })
  const folderOptions: FolderOption[] = $derived(buildFolderOptions(images))
  // Un dossier renommé ou déplacé disparaît des lieux connus : le filtre ne
  // doit pas rester accroché à un chemin qui n'existe plus et vider la grille.
  $effect(() => {
    if (folder && !folderOptions.some((option) => option.value === folder)) {
      folder = null
    }
  })
  const folderCrumbs = $derived(folder ? folderBreadcrumb(folder) : [])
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
  const versionedImages = $derived(
    thumbnailVersion === 0
      ? images
      : images.map((image) => ({
          ...image,
          thumbUrl: `${image.thumbUrl.split('?')[0]}?v=${thumbnailVersion}`
        }))
  )
  const timelineFiltered = $derived(filterImages(versionedImages, context, filters, query))
  const gridImages = $derived(
    selectImages(versionedImages, context, { query, filters, sort, randomRanks })
  )
  const timeline = $derived(buildTimeline(timelineFiltered))
  const selectionActive = $derived(query.trim() !== '' || hasActiveFilters(filters))
  const emptyLabel = $derived(
    selectionActive ? 'Aucune œuvre' : 'Aucune œuvre dans ce coffre'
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
    folder
    selectedTypes.size
    selectedMovements.size
    selectedTags.size
    favoritesOnly
    sourceFolder
    untrack(() => selectedIds.clear())
  })

  // Les feuilles couvrent la vue : la galerie derrière ne défile plus tant
  // qu'elles sont ouvertes.
  $effect(() => {
    if (!settingsOpen && !shortcutSheetOpen) {
      return
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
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

  // La sélection de masse suit exactement ce que la grille montre : recherche,
  // tri et filtres en cours, donc le dossier filtré et ses descendants.
  function selectAllVisible(): void {
    if (view !== 'grid') {
      return
    }
    selectedIds.clear()
    for (const image of gridImages) {
      selectedIds.add(image.id)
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
    const vaultPath = sourceFolder
    if (!vaultPath) {
      return
    }
    const current = await window.api.readMetadata(vaultPath, id)
    const changes = bulkChanges(current, action)
    if (!changes) {
      return
    }
    const result = await window.api.writeMetadata(vaultPath, id, changes)
    // Une réponse de l'ancien coffre ne doit pas toucher la collection qui
    // l'a remplacé, même si l'identifiant relatif s'y retrouve.
    if (sourceFolder !== vaultPath) {
      return
    }
    if (result.renameError) {
      bulkRenameNotices = [...bulkRenameNotices, result.renameError]
    }
    if (result.id !== id) {
      renameImage(vaultPath, id, result)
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
    if (shortcutSheetOpen) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        shortcutSheetOpen = false
      }
      return
    }

    if (settingsOpen) {
      // La feuille des réglages capte Échap elle-même (brouillon, modale des
      // valeurs) et ferme ce qu'il faut ; le raccourci global se retire.
      return
    }

    if (
      (event.metaKey || event.ctrlKey) &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === 'a' &&
      view === 'grid' &&
      viewerIndex === null
    ) {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      event.preventDefault()
      selectAllVisible()
      return
    }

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
    folder = null
    selectedTypes.clear()
    selectedMovements.clear()
    selectedTags.clear()
    favoritesOnly = false
    randomRanks = null
    // Changer de coffre ramène toujours à la grille, jamais à la timeline de
    // l'ancien dossier.
    view = 'grid'
    // Les caches appartiennent au coffre précédent : ils ne doivent pas
    // s'afficher une fraction de seconde pendant que le nouveau scan arrive.
    metadata.clear()
    favorites.clear()
    persisted.clear()
    dismissedSuggestions.clear()
    fieldSchemaReady = false
    clearSelection()
    clearBulkFailure()
  }

  function resetSettings(): void {
    settings = { ...DEFAULT_VAULT_SETTINGS }
    settingsError = null
    cacheState = 'idle'
  }

  async function loadVaultSettings(vaultPath: string): Promise<void> {
    try {
      const loaded = await window.api.getVaultSettings(vaultPath)
      if (sourceFolder !== vaultPath) {
        return
      }
      settings = loaded
      settingsError = null
    } catch (cause) {
      // Les réglages sont une commodité : leur échec ne bloque jamais la
      // galerie, on repart simplement des valeurs par défaut.
      console.error('Réglages illisibles', cause)
      if (sourceFolder === vaultPath) {
        resetSettings()
      }
    }
  }

  // Le schéma ne bloque jamais la galerie : un échec retombe sur les champs de
  // base, et les valeurs déjà écrites restent lisibles comme tags libres.
  async function loadFieldSchema(vaultPath: string): Promise<void> {
    try {
      const loaded = await window.api.getFieldSchema(vaultPath)
      if (sourceFolder !== vaultPath) {
        return
      }
      fieldSchema = loaded
      fieldSchemaReady = true
    } catch (cause) {
      console.error('Schéma des champs illisible', cause)
      if (sourceFolder === vaultPath) {
        fieldSchema = defaultFieldSchema()
        fieldSchemaReady = true
      }
    }
  }

  async function applyFieldSchema(
    schema: FieldSchema,
    refreshCatalog = true
  ): Promise<void> {
    const vaultPath = sourceFolder
    if (!vaultPath) {
      return
    }
    // Application immédiate : la pastille, le panneau et l'invite réagissent au
    // clic sans attendre l'écriture du fichier. L'échec restaure l'état d'avant.
    // La copie simple est indispensable : un proxy Svelte ne franchit pas l'IPC.
    const payload = cloneFieldSchema(schema)
    const previous = fieldSchema
    const revision = ++fieldSchemaRevision
    fieldSchema = payload
    try {
      const saved = await window.api.setFieldSchema(vaultPath, payload, refreshCatalog)
      if (sourceFolder === vaultPath && revision === fieldSchemaRevision) {
        fieldSchema = saved
      }
    } catch (cause) {
      if (sourceFolder === vaultPath && revision === fieldSchemaRevision) {
        fieldSchema = previous
      }
      // Le schéma est une préférence du coffre : son échec ne bloque jamais la
      // contemplation, mais il ne doit pas passer sous silence.
      console.error('Schéma des champs non enregistré', cause)
      error = 'Schéma des champs non enregistré.'
    }
  }

  async function renameField(slug: string, label: string): Promise<void> {
    const vaultPath = sourceFolder
    if (!vaultPath) {
      throw new Error('Aucun coffre ouvert')
    }
    const saved = await window.api.renameField(vaultPath, slug, label)
    if (sourceFolder === vaultPath) {
      fieldSchema = saved
    }
  }

  function setFieldHidden(slug: string, hidden: boolean): void {
    void applyFieldSchema({
      ...fieldSchema,
      custom: fieldSchema.custom.map((field) =>
        field.slug === slug ? { ...field, hidden } : field
      )
    })
  }

  function deleteField(slug: string): void {
    void applyFieldSchema({
      ...fieldSchema,
      custom: fieldSchema.custom.filter((field) => field.slug !== slug)
    })
  }

  function adoptField(prefix: string, label = prefix): void {
    if (fieldSchema.custom.some((field) => field.slug === prefix)) {
      return
    }
    void applyFieldSchema({
      ...fieldSchema,
      custom: [
        ...fieldSchema.custom,
        {
          slug: prefix,
          label,
          kind: 'text',
          order: fieldSchema.custom.length,
          hidden: false
        }
      ]
    })
  }

  // L'invite de première ouverture : les champs de base restent tels quels, les
  // préfixes cochés deviennent des champs, les autres sont refusés pour de bon.
  function closeFieldInvite(adopted: readonly string[]): void {
    const known = new Set(fieldSchema.custom.map((field) => field.slug))
    const added = adopted
      .filter((prefix) => !known.has(prefix))
      .map((prefix, index) => ({
        slug: prefix,
        label: prefix,
        kind: 'text' as const,
        order: fieldSchema.custom.length + index,
        hidden: false
      }))
    const refused = detectedPrefixes.filter((prefix) => !adopted.includes(prefix))
    void applyFieldSchema({
      ...fieldSchema,
      custom: [...fieldSchema.custom, ...added],
      refusedTags: [...new Set([...fieldSchema.refusedTags, ...refused])],
      firstOpenDone: true
    })
  }

  // Signature stable d'un schéma : sert à ne pas relire tout le coffre quand
  // seuls les réglages d'affichage ont changé.
  function schemaKey(schema: FieldSchema): string {
    return JSON.stringify(cloneFieldSchema(schema))
  }

  // Enregistrement explicite de la feuille : les renommages d'abord (ils
  // réécrivent les tags des fichiers), puis le schéma final et les préférences.
  // Un renommage déjà appliqué est sauté : une reprise après panne reste sûre.
  async function saveSettingsSheet(changes: {
    settings: VaultSettings
    schema: FieldSchema
    renames: FieldRename[]
  }): Promise<{ settings: VaultSettings; schema: FieldSchema }> {
    const vaultPath = sourceFolder
    if (!vaultPath) {
      throw new Error('Aucun coffre ouvert')
    }
    settingsError = null
    try {
      let currentSchema = fieldSchema
      for (const rename of changes.renames) {
        const pending = currentSchema.custom.some(
          (field) => field.slug === rename.from
        )
        if (!pending) {
          continue
        }
        currentSchema = await window.api.renameField(
          vaultPath,
          rename.from,
          rename.label
        )
        if (sourceFolder === vaultPath) {
          fieldSchema = currentSchema
        }
      }
      // Un renommage réécrit déjà le catalogue et le schéma : ne repasser par
      // `fields:set` que si le brouillon contient encore autre chose. Sans ce
      // garde-fou, un simple réglage de diaporama relisait tout le coffre.
      const schema =
        schemaKey(changes.schema) === schemaKey(fieldSchema)
          ? fieldSchema
          : await window.api.setFieldSchema(vaultPath, cloneFieldSchema(changes.schema))
      const saved = await window.api.setVaultSettings(vaultPath, {
        slideshowSeconds: changes.settings.slideshowSeconds,
        imageWidth: changes.settings.imageWidth
      })
      if (sourceFolder === vaultPath) {
        fieldSchema = schema
        settings = saved
      }
      return { settings: saved, schema }
    } catch (cause) {
      console.error('Réglages non enregistrés', cause)
      settingsError =
        cause instanceof Error ? cause.message : 'Réglages non enregistrés.'
      throw cause
    }
  }

  function openSettings(): void {
    settingsError = null
    // Une reconstruction en cours garde son état : la rouvrir ne doit pas
    // faire croire qu'elle est terminée.
    if (cacheState !== 'working') {
      cacheState = 'idle'
    }
    settingsOpen = true
  }

  async function rebuildCache(): Promise<void> {
    const vaultPath = sourceFolder
    if (!vaultPath || cacheState === 'working') {
      return
    }
    cacheState = 'working'
    try {
      await window.api.rebuildThumbnailCache(vaultPath)
      if (sourceFolder !== vaultPath) {
        return
      }
      // Les URL de vignette n'ont pas changé : une version dans la requête
      // force Chromium à relire le cache reconstruit au lieu de sa copie.
      // Elle est portée par l'état, donc les mises à jour suivantes la gardent.
      thumbnailVersion = Date.now()
      cacheState = 'done'
    } catch (cause) {
      console.error('Reconstruction du cache impossible', cause)
      if (sourceFolder === vaultPath) {
        cacheState = 'failed'
      }
    }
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

  function toggleFolder(value: string): void {
    folder = folder === value ? null : value
  }

  function clearFilter(
    category: 'artist' | 'folder' | 'types' | 'movements' | 'tags'
  ): void {
    if (category === 'artist') {
      artist = null
    } else if (category === 'folder') {
      folder = null
    } else if (category === 'types') {
      selectedTypes.clear()
    } else if (category === 'movements') {
      selectedMovements.clear()
    } else {
      selectedTags.clear()
    }
  }

  async function loadMetadata(): Promise<void> {
    const vaultPath = sourceFolder
    if (!vaultPath) {
      return
    }
    const catalog = await window.api.listMetadata(vaultPath)
    if (sourceFolder !== vaultPath) {
      return
    }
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
    const vaultPath = sourceFolder
    if (!vaultPath) {
      return
    }
    const token = (intents.get(id) ?? 0) + 1
    intents.set(id, token)
    pending.add(id)
    applyFavorite(id, favorite)
    if (writeFailure?.id === id) {
      dismissFailure()
    }

    try {
      await writer.set(id, favorite)
      if (sourceFolder === vaultPath && intents.get(id) === token) {
        pending.delete(id)
      }
    } catch (cause) {
      if (sourceFolder !== vaultPath || intents.get(id) !== token) {
        return
      }
      pending.delete(id)
      applyFavorite(id, persisted.has(id))
      throw cause
    }
  }

  // Le renommage change l'identifiant dérivé du chemin : la grille, les
  // favoris et l'éventuelle erreur affichée doivent suivre la même œuvre.
  function renameImage(
    vaultPath: string,
    oldId: string,
    result: MetadataWriteResult
  ): void {
    if (vaultPath !== sourceFolder) {
      return
    }
    const found = images.find((entry) => entry.id === oldId)
    if (!found) {
      return
    }
    images = images.map((entry) =>
      entry.id === oldId ? rekeyEntry(entry, result.id, result.name) : entry
    )
    viewerImages = viewerImages.map((entry) =>
      entry.id === oldId ? rekeyEntry(entry, result.id, result.name) : entry
    )
    rekeyIdCollections(oldId, result.id, { metadata, favorites, persisted, selectedIds })
    // Le fichier vient d'être relu : l'entrée du catalogue suit le nouvel id.
    metadata.set(result.id, result.metadata)
    randomRanks = rekeyRanks(randomRanks, oldId, result.id)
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
      return entry ? keepKnownDimensions(entry, image) : rekeyEntry(image, to, image.name)
    }
    images = images.map(replace)
    viewerImages = viewerImages.map(replace)
    rekeyIdCollections(from, to, { metadata, favorites, persisted, selectedIds })
    randomRanks = rekeyRanks(randomRanks, from, to)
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
  function syncFavoriteFromFile(vaultPath: string, id: string, favorite: boolean): void {
    if (vaultPath !== sourceFolder || pending.has(id)) {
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
    const vaultPath = sourceFolder
    if (!vaultPath) {
      return
    }
    const ids = await window.api.listFavorites(vaultPath)
    if (sourceFolder !== vaultPath) {
      return
    }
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

  async function openVaultPath(path: string, name?: string): Promise<boolean> {
    if (vaultBusy) {
      return false
    }
    vaultBusy = true
    try {
      const result = await window.api.openVault(path, name)
      vaults = result.vaults
      pendingVault = null

      if (result.missing) {
        // Au lancement, l'accueil porte la mention ; en cours d'utilisation, la
        // galerie ouverte ne bascule pas d'autorité vers un dossier absent.
        if (vault) {
          error = `Dossier introuvable : ${path}`
        } else {
          missingVaultPath = path
        }
        return false
      }

      error = null
      dismissFailure()
      resetLibrary()
      // Une visionneuse ouverte appartenait à l'ancien coffre : elle se ferme
      // sans transition, la galerie entière étant remplacée.
      transition = null
      ++transitionToken
      viewerIndex = null
      viewerImages = []
      // Les écritures en vol appartiennent au coffre précédent : leurs ids
      // relatifs pourraient désigner une autre œuvre dans le nouveau.
      pending.clear()
      intents.clear()
      writer = createWriter(result.vault.path)
      vault = result.vault
      missingVaultPath = null
      vaultMissing = false
      // Chargés avant la grille pour que la largeur soit déjà la bonne, sans
      // reflow visible à l'arrivée des images.
      await loadVaultSettings(result.vault.path)
      await loadFieldSchema(result.vault.path)
      images = result.images
      window.scrollTo({ top: 0 })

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
      return true
    } catch (cause) {
      console.error('Ouverture du coffre impossible', cause)
      error = 'Impossible de lire ce dossier. Vérifiez ses permissions.'
      return false
    } finally {
      vaultBusy = false
    }
  }

  async function initialize(): Promise<void> {
    try {
      const setup = await window.api.getVaults()
      vaults = setup.vaults
      if (setup.lastVaultPath) {
        await openVaultPath(setup.lastVaultPath)
      }
    } catch (cause) {
      console.error('Chargement initial impossible', cause)
      error = 'Impossible de lire la liste des coffres.'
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
        syncFavoriteFromFile(update.folder, entry.id, entry.metadata.favorite)
      }
    })
    const unsubscribeLibrary = window.api.onLibraryUpdated(applyLibraryUpdate)
    const unsubscribeAvailability = window.api.onVaultUnavailable(
      (update: VaultAvailability) => {
        if (update.path === sourceFolder) {
          vaultMissing = update.missing
        }
      }
    )
    const unsubscribeReloaded = window.api.onLibraryReloaded((update: LibraryReload) => {
      if (update.folder !== sourceFolder) {
        return
      }
      images = update.images
      vaultMissing = false
      // Le dossier est revenu : la bannière d'absence n'a plus de raison
      // d'occuper l'écran.
      if (error === `Dossier introuvable : ${update.folder}`) {
        error = null
      }
      void (async () => {
        try {
          await loadMetadata()
          await loadFavorites()
          syncFavoritesFromCatalog()
        } catch (cause) {
          console.error('Coffre rouvert, caches illisibles', cause)
        }
      })()
    })
    const unsubscribeShortcutHelp = window.api.onShortcutHelp(() => {
      shortcutSheetOpen = !shortcutSheetOpen
    })
    window.addEventListener('keydown', onWindowKeydown)
    void initialize()
    return () => {
      unsubscribeCatalog()
      unsubscribeLibrary()
      unsubscribeAvailability()
      unsubscribeReloaded()
      unsubscribeShortcutHelp()
      window.removeEventListener('keydown', onWindowKeydown)
    }
  })

  async function chooseVaultFolder(): Promise<void> {
    try {
      const result = await window.api.chooseVaultFolder()
      if (result.cancelled || !result.path) {
        return
      }
      error = null
      // Un dossier déjà connu s'ouvre tel quel : son étiquette existante ne
      // doit pas être écrasée par le nom par défaut du sélecteur.
      const known = vaults.find((candidate) => candidate.path === result.path)
      if (known) {
        if (known.path !== sourceFolder || vaultMissing) {
          await openVaultPath(known.path)
        }
        return
      }
      pendingVault = { path: result.path, name: result.name }
    } catch (cause) {
      console.error('Choix du dossier impossible', cause)
      error = 'Impossible de lire ce dossier. Vérifiez ses permissions.'
    }
  }

  async function confirmVault(name: string): Promise<void> {
    if (pendingVault) {
      await openVaultPath(pendingVault.path, name)
    }
  }

  function cancelVault(): void {
    pendingVault = null
  }

  async function selectVault(path: string): Promise<void> {
    if (path === sourceFolder) {
      return
    }
    await openVaultPath(path)
  }

  async function retryVault(path: string): Promise<void> {
    await openVaultPath(path)
  }

  async function renameVault(path: string, name: string): Promise<void> {
    try {
      vaults = await window.api.renameVault(path, name)
      if (vault?.path === path) {
        vault = vaults.find((candidate) => candidate.path === path) ?? vault
      }
    } catch (cause) {
      console.error('Renommage du coffre impossible', cause)
      error = 'Impossible de renommer ce coffre.'
    }
  }

  async function startVaultTitleRename(): Promise<void> {
    if (!vault) {
      return
    }
    vaultTitleDraft = vault.name
    renamingVaultTitle = true
    await tick()
    vaultTitleInput?.focus()
    vaultTitleInput?.select()
  }

  function commitVaultTitle(): void {
    if (!renamingVaultTitle || !vault) {
      return
    }
    renamingVaultTitle = false
    void renameVault(vault.path, vaultTitleDraft)
  }

  function cancelVaultTitle(): void {
    renamingVaultTitle = false
  }

  async function removeVault(path: string): Promise<void> {
    const wasCurrent = sourceFolder === path
    try {
      vaults = await window.api.removeVault(path)
      if (!wasCurrent) {
        return
      }
      // Retirer le coffre ouvert ramène l'accueil des coffres ; les fichiers
      // restent intacts sur le disque.
      transition = null
      ++transitionToken
      viewerIndex = null
      viewerImages = []
      vault = null
      missingVaultPath = null
      vaultMissing = false
      images = []
      pending.clear()
      intents.clear()
      resetLibrary()
      resetSettings()
    } catch (cause) {
      console.error('Retrait du coffre impossible', cause)
      error = 'Impossible de retirer ce coffre.'
    }
  }

  async function revealVault(): Promise<void> {
    const path = sourceFolder
    if (!path) {
      return
    }
    try {
      const failure = await window.api.revealVault(path)
      if (failure) {
        console.error(`Dossier non ouvert : ${path}`, failure)
        error = 'Impossible d’ouvrir le dossier dans le gestionnaire de fichiers.'
      }
    } catch (cause) {
      console.error('Ouverture du dossier impossible', cause)
      error = 'Impossible d’ouvrir le dossier dans le gestionnaire de fichiers.'
    }
  }

  const revealLabel = navigator.userAgent.includes('Windows')
    ? 'Afficher le dossier dans l’Explorateur'
    : 'Afficher le dossier dans le Finder'
</script>

<div class="stage" inert={shortcutSheetOpen || settingsOpen}>
  {#if loading}
    <div class="screen" in:screen out:screen>
      <div class="state">Chargement…</div>
    </div>
  {:else if !vault}
    <div class="screen" in:screen out:screen>
      <Welcome
        {vaults}
        missingPath={missingVaultPath}
        pending={pendingVault}
        busy={vaultBusy}
        onopen={(path) => void selectVault(path)}
        onchoose={() => void chooseVaultFolder()}
        onretry={(path) => void retryVault(path)}
        onsubmit={(name) => void confirmVault(name)}
        oncancel={cancelVault}
      />
      {#if error}
        <p class="banner" role="alert">{error}</p>
      {/if}
    </div>
  {:else}
    {#key vault.path}
      <div class="screen" in:screen out:screen>
        {#if error}
          <p class="banner" role="alert">{error}</p>
        {/if}
  <!-- La vue reste montée pour conserver le défilement, mais elle est inerte
       tant que la visionneuse est ouverte : ni tabulation ni clic ne doivent
       l'atteindre par-dessous. -->
  <div
    class="library"
    style:--image-width={`${settings.imageWidth}px`}
    inert={viewerIndex !== null}
  >
    <nav class="topbar" aria-label="Vues">
      <button
        type="button"
        class="shortcuts-hint"
        title="Afficher les raccourcis clavier"
        aria-label="Afficher les raccourcis clavier"
        aria-keyshortcuts="Meta+H Control+H"
        onclick={() => (shortcutSheetOpen = true)}
      >
        <kbd>{shortcutModifier}</kbd><kbd>H</kbd>
        <span>Raccourcis</span>
      </button>

      {#if renamingVaultTitle}
        <form
          class="vault-title vault-title-form"
          onsubmit={(event) => {
            event.preventDefault()
            commitVaultTitle()
          }}
        >
          <input
            bind:this={vaultTitleInput}
            bind:value={vaultTitleDraft}
            aria-label="Nom du coffre"
            onblur={commitVaultTitle}
            onkeydown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                cancelVaultTitle()
              }
            }}
          />
        </form>
      {:else}
        <button
          type="button"
          class="vault-title"
          title="Renommer le coffre"
          aria-label={`Renommer le coffre « ${vault.name} »`}
          onclick={() => void startVaultTitleRename()}
        >
          <span class="vault-name">{vault.name}</span>
          {#if vaultMissing}
            <span class="vault-missing">Dossier introuvable</span>
          {/if}
        </button>
      {/if}

      <div class="controls">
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
        <VaultMenu
          {vault}
          {vaults}
          missing={vaultMissing}
          pending={pendingVault}
          busy={vaultBusy}
          onselect={(path) => void selectVault(path)}
          onrename={(path, name) => void renameVault(path, name)}
          onremove={(path) => void removeVault(path)}
          onchoose={() => void chooseVaultFolder()}
          onsubmit={(name) => void confirmVault(name)}
          oncancel={cancelVault}
        />
        <button
          type="button"
          class="finder"
          title={revealLabel}
          aria-label={revealLabel}
          disabled={vaultMissing}
          onclick={() => void revealVault()}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M1.5 4.5h4.2l1 1h7.8v7.5h-13z"
              fill="none"
              stroke="currentColor"
              stroke-width="1"
            />
          </svg>
        </button>
        <button
          type="button"
          class="settings"
          title="Réglages"
          aria-label="Réglages"
          onclick={openSettings}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 5h12M2 11h12" fill="none" stroke="currentColor" stroke-width="1" />
            <circle cx="6" cy="5" r="1.6" fill="currentColor" />
            <circle cx="10.5" cy="11" r="1.6" fill="currentColor" />
          </svg>
        </button>
      </div>
    </nav>

    <LibraryBar
      {query}
      {sort}
      showSort={view === 'grid'}
      {filters}
      {counts}
      visibility={filterVisibility}
      folders={folderOptions}
      imageCount={images.length}
      onquery={(value) => (query = value)}
      onsort={chooseSort}
      onartist={toggleArtist}
      onfolder={toggleFolder}
      ontype={(value) => toggleIn(selectedTypes, value)}
      onmovement={(value) => toggleIn(selectedMovements, value)}
      ontag={(value) => toggleIn(selectedTags, value)}
      onclear={clearFilter}
      onfavoritesonly={() => (favoritesOnly = !favoritesOnly)}
    />
    <ActiveChips {chips} />

    {#if view === 'grid' && folder}
      <nav class="breadcrumb" aria-label="Dossier filtré">
        <button
          type="button"
          title="Revenir à tout le coffre"
          onclick={() => (folder = null)}
        >
          {vault.name}
        </button>
        {#each folderCrumbs as crumb (crumb.path)}
          <span aria-hidden="true">/</span>
          <button type="button" onclick={() => (folder = crumb.path)}>
            {crumb.name}
          </button>
        {/each}
      </nav>
    {/if}

    {#if view === 'grid'}
      <MasonryGrid
        images={gridImages}
        {metadata}
        {favorites}
        selected={selectedIds}
        imageWidth={settings.imageWidth}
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
        {#if selectedIds.size < gridImages.length}
          <button
            type="button"
            class="bulk-select-all"
            title="Sélectionner les {gridImages.length} œuvres visibles"
            onclick={selectAllVisible}
            disabled={bulkBusy}
          >
            Tout sélectionner
          </button>
        {/if}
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
            title={bulkAllFavorites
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
        <span class="bulk-hint">
          {shortcutModifier}A tout sélectionner · esc pour désélectionner
        </span>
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
      vaultPath={vault.path}
      images={viewerImages}
      {favorites}
      catalog={metadata}
      {fieldSchema}
      index={viewerIndex}
      showAddedPeriod={viewerSource === 'timeline'}
      slideSeconds={settings.slideshowSeconds}
      folderFilter={folder}
      dismissedSuggestions={dismissedSuggestions}
      transitioning={transition?.direction === 'enter'}
      exiting={transition?.direction === 'exit'}
      onfavoritetoggle={toggleFavorite}
      onfavoriteread={syncFavoriteFromFile}
      onidentitychange={renameImage}
      oncurrentchange={(index) => (viewerIndex = index)}
      onsuggestiondismiss={(key) => dismissedSuggestions.add(key)}
      onrenamefield={renameField}
      onhidefield={setFieldHidden}
      ondeletefield={deleteField}
      onconvertfield={adoptField}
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
      </div>
    {/key}
  {/if}
</div>

<SettingsSheet
  open={settingsOpen}
  vaultPath={sourceFolder}
  {settings}
  {fieldSchema}
  error={settingsError}
  {cacheState}
  inert={shortcutSheetOpen}
  onclose={() => (settingsOpen = false)}
  onrebuild={() => void rebuildCache()}
  onsave={saveSettingsSheet}
/>

{#if showFieldInvite}
  <FieldInvite prefixes={detectedPrefixes} onclose={closeFieldInvite} />
{/if}

<ShortcutSheet open={shortcutSheetOpen} onclose={() => (shortcutSheetOpen = false)} />

{#if writeFailure}
  <button
    type="button"
    class="write-failure"
    aria-live="polite"
    title="Réessayer l’enregistrement"
    inert={settingsOpen || shortcutSheetOpen}
    onclick={retryFavorite}
  >
    non enregistré
  </button>
{/if}

<style>
  /* Les écrans se superposent le temps du fondu : la scène garde la hauteur du
     plus grand, puis se resserre quand l'ancien sort. */
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .screen {
    grid-area: 1 / 1;
    min-width: 0;
  }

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
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 18px;
    align-items: center;
    padding: 22px 32px 10px;
    background: var(--paper);
  }

  .shortcuts-hint {
    display: inline-flex;
    grid-column: 1;
    gap: 4px;
    align-items: baseline;
    justify-self: start;
    font-size: 11px;
  }

  .shortcuts-hint kbd {
    padding: 1px 4px;
    color: var(--ink);
    font-family: inherit;
    font-size: 10px;
    line-height: 1.3;
    background: #f3efe6;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
  }

  .shortcuts-hint span {
    margin-left: 2px;
    letter-spacing: 0.03em;
  }

  .topbar .vault-title {
    display: flex;
    grid-column: 2;
    gap: 8px;
    align-items: baseline;
    min-width: 0;
    max-width: 44vw;
    padding: 0;
    color: var(--muted);
    font-family: var(--display);
    font-size: 26px;
    font-weight: 500;
    line-height: 1.15;
    letter-spacing: 0.01em;
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .topbar .vault-title:hover {
    color: var(--ink);
  }

  .topbar .vault-title:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .vault-title-form {
    align-items: center;
    cursor: default;
  }

  .vault-title-form input {
    width: min(44vw, 360px);
    min-width: 0;
    padding: 1px 4px;
    color: var(--ink);
    font-family: var(--display);
    font-size: 26px;
    font-weight: 500;
    line-height: 1.15;
    letter-spacing: 0.01em;
    background: none;
    border: 0;
    border-bottom: 1px solid rgb(58 54 48 / 28%);
  }

  .vault-title-form input:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .vault-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .vault-missing {
    font-family: inherit;
    font-size: 10px;
    letter-spacing: 0.03em;
    white-space: nowrap;
  }

  .controls {
    display: flex;
    grid-column: 3;
    gap: 18px;
    align-items: center;
    justify-self: end;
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

  .topbar .finder,
  .topbar .settings {
    display: inline-flex;
    align-items: center;
  }

  .topbar .settings {
    padding: 2px;
  }

  .topbar .finder:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .breadcrumb {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: baseline;
    padding: 8px 32px 0;
    color: var(--muted);
    font-size: 11px;
    letter-spacing: 0.04em;
  }

  .breadcrumb button {
    padding: 0;
    color: var(--muted);
    font-family: inherit;
    font-size: inherit;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .breadcrumb button:hover,
  .breadcrumb button:focus-visible {
    color: var(--ink);
  }

  .breadcrumb button:focus-visible {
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
