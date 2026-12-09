<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { SvelteMap, SvelteSet } from 'svelte/reactivity'
  import Welcome from './Welcome.svelte'
  import MasonryGrid from './MasonryGrid.svelte'
  import Timeline from './Timeline.svelte'
  import FullscreenViewer from './FullscreenViewer.svelte'
  import LibraryBar from './LibraryBar.svelte'
  import ActiveChips from './ActiveChips.svelte'
  import { buildTimeline } from './timeline/grouping'
  import { FavoriteWriter } from './favorites/favoriteWriter'
  import { countVocabulary } from './library/counts'
  import { hasActiveFilters } from './library/filters'
  import type { Filters } from './library/filters'
  import { drawRanks } from './library/random'
  import { filterImages, selectImages } from './library/select'
  import type { SortKey } from './library/sort'
  import type { ImageEntry, ImageMetadata, MetadataWriteResult } from '../../shared/types'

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

  const filters = $derived<Filters>({
    artist,
    types: [...selectedTypes],
    movements: [...selectedMovements],
    tags: [...selectedTags],
    favoritesOnly
  })
  const context = $derived({ metadata, favorites })
  const counts = $derived(countVocabulary(images, metadata))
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

  function openViewer(
    source: 'grid' | 'timeline',
    index: number,
    element: HTMLElement
  ): void {
    viewerSource = source
    viewerImages = [...(source === 'timeline' ? timeline.images : gridImages)]
    trigger = element
    viewerIndex = index
  }

  async function closeViewer(): Promise<void> {
    viewerIndex = null
    // Le temps que `inert` soit retiré, sinon le focus est refusé.
    await tick()
    trigger?.focus()
    trigger = null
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
  }

  function toggleFavorite(id: string): void {
    setFavorite(id, !isFavorite(id))
  }

  // Écriture optimiste, sérialisée par œuvre : le cœur change tout de suite,
  // et seule la dernière intention fait foi en cas de clics rapides.
  function setFavorite(id: string, favorite: boolean): void {
    const token = (intents.get(id) ?? 0) + 1
    intents.set(id, token)
    pending.add(id)
    applyFavorite(id, favorite)
    if (writeFailure?.id === id) {
      dismissFailure()
    }

    writer
      .set(id, favorite)
      .then(() => {
        if (intents.get(id) === token) {
          pending.delete(id)
        }
      })
      .catch((cause) => {
        console.error(`Favori non écrit : ${id}`, cause)
        if (intents.get(id) !== token) {
          return
        }
        pending.delete(id)
        applyFavorite(id, persisted.has(id))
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
    const unsubscribe = window.api.onCatalogUpdated((update) => {
      // Un lot de l'ancien dossier ne doit jamais entrer dans la nouvelle
      // collection, même si les identifiants relatifs se ressemblent.
      if (update.folder !== sourceFolder) {
        return
      }
      for (const entry of update.entries) {
        metadata.set(entry.id, entry.metadata)
      }
    })
    void initialize()
    return unsubscribe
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
  <div inert={viewerIndex !== null}>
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
        {emptyLabel}
        onopen={(index, element) => openViewer('grid', index, element)}
        onfavoritetoggle={toggleFavorite}
      />
    {:else}
      <Timeline
        months={timeline.months}
        {emptyLabel}
        onopen={(index, element) => openViewer('timeline', index, element)}
      />
    {/if}
  </div>
  {#if viewerIndex !== null}
    <FullscreenViewer
      images={viewerImages}
      {favorites}
      index={viewerIndex}
      showAddedPeriod={viewerSource === 'timeline'}
      onfavoritetoggle={toggleFavorite}
      onfavoriteread={syncFavoriteFromFile}
      onidentitychange={renameImage}
      onclose={closeViewer}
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
    transition: color 180ms ease;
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
