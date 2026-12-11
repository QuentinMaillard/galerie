<script lang="ts">
  import Heart from './Heart.svelte'
  import SearchInput from './SearchInput.svelte'
  import SortSelect from './SortSelect.svelte'
  import FilterMenu from './FilterMenu.svelte'
  import type { VocabularyCounts } from './library/counts'
  import type { Filters, FilterVisibility } from './library/filters'
  import type { FolderOption } from './library/folders'
  import type { SortKey } from './library/sort'

  type ClearableCategory = 'artist' | 'folder' | 'types' | 'movements' | 'tags'

  let {
    query,
    sort,
    showSort,
    filters,
    counts,
    visibility,
    folders,
    imageCount,
    onquery,
    onsort,
    onartist,
    onfolder,
    ontype,
    onmovement,
    ontag,
    onclear,
    onfavoritesonly
  }: {
    query: string
    sort: SortKey
    showSort: boolean
    filters: Filters
    counts: VocabularyCounts
    visibility: FilterVisibility
    folders: readonly FolderOption[]
    imageCount: number
    onquery: (value: string) => void
    onsort: (sort: SortKey) => void
    onartist: (value: string) => void
    onfolder: (value: string) => void
    ontype: (value: string) => void
    onmovement: (value: string) => void
    ontag: (value: string) => void
    onclear: (category: ClearableCategory) => void
    onfavoritesonly: () => void
  } = $props()
</script>

<div class="bar">
  <SearchInput {query} {onquery} />

  {#if showSort}
    <SortSelect {sort} {onsort} />
    {#if sort === 'random'}
      <button type="button" class="redraw" onclick={() => onsort('random')}>
        Relancer le tirage
      </button>
    {/if}
  {/if}

  <div class="menus">
    {#if folders.length > 0}
      <FilterMenu
        label="Dossier"
        options={folders}
        selected={filters.folder ? [filters.folder] : []}
        multiple={false}
        showAll
        allLabel="Tout le coffre"
        allCount={imageCount}
        ontoggle={onfolder}
        onclear={() => onclear('folder')}
      />
    {/if}
    {#if visibility.artist}
      <FilterMenu
        label="Artiste"
        options={counts.artists}
        selected={filters.artist ? [filters.artist] : []}
        multiple={false}
        ontoggle={onartist}
        onclear={() => onclear('artist')}
      />
    {/if}
    {#if visibility.types}
      <FilterMenu
        label="Type"
        options={counts.types}
        selected={filters.types}
        multiple
        ontoggle={ontype}
        onclear={() => onclear('types')}
      />
    {/if}
    {#if visibility.movements}
      <FilterMenu
        label="Mouvement"
        options={counts.movements}
        selected={filters.movements}
        multiple
        ontoggle={onmovement}
        onclear={() => onclear('movements')}
      />
    {/if}
    <FilterMenu
      label="Tag"
      options={counts.tags}
      selected={filters.tags}
      multiple
      ontoggle={ontag}
      onclear={() => onclear('tags')}
    />
  </div>

  {#if visibility.favorites}
    <button
      type="button"
      class="favorites"
      class:active={filters.favoritesOnly}
      aria-pressed={filters.favoritesOnly}
      aria-label="N’afficher que les favoris"
      onclick={onfavoritesonly}
    >
      <Heart size={13} filled={filters.favoritesOnly} />
      <span>Favoris</span>
    </button>
  {/if}
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 18px;
    align-items: baseline;
    padding: 6px 32px 10px;
  }

  .menus {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
  }

  .redraw {
    padding: 2px 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .redraw:hover {
    color: var(--ink);
  }

  .redraw:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .favorites {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    padding: 2px 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 0;
    cursor: pointer;
    transition: color var(--dur-touch) var(--ease-settle);
  }

  .favorites:hover,
  .favorites.active {
    color: var(--ink);
  }

  .favorites:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }
</style>
