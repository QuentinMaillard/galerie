<script lang="ts">
  import { onMount } from 'svelte'
  import Welcome from './Welcome.svelte'
  import MasonryGrid from './MasonryGrid.svelte'
  import FullscreenViewer from './FullscreenViewer.svelte'
  import type { ImageEntry } from '../../shared/types'

  let loading = $state(true)
  let sourceFolder = $state<string | null>(null)
  let images = $state<ImageEntry[]>([])
  let viewerIndex = $state<number | null>(null)
  let error = $state<string | null>(null)

  onMount(async () => {
    try {
      const settings = await window.api.getSettings()
      sourceFolder = settings.sourceFolder
      if (sourceFolder) {
        images = await window.api.listImages()
      }
    } catch (cause) {
      console.error('Chargement initial impossible', cause)
      error = 'Impossible de lire le dossier des œuvres.'
    } finally {
      // Sans cela, une erreur laisserait l'écran « Chargement… » pour toujours.
      loading = false
    }
  })

  async function chooseFolder(): Promise<void> {
    try {
      const result = await window.api.chooseFolder()
      if (result.cancelled) {
        return
      }
      error = null
      sourceFolder = result.folder
      images = result.images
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
  <!-- La grille reste montée pour conserver le défilement, mais elle est inerte
       tant que la visionneuse est ouverte : ni tabulation ni clic ne doivent
       l'atteindre par-dessous. -->
  <div inert={viewerIndex !== null}>
    <MasonryGrid {images} onopen={(index) => (viewerIndex = index)} />
  </div>
  {#if viewerIndex !== null}
    <FullscreenViewer {images} index={viewerIndex} onclose={() => (viewerIndex = null)} />
  {/if}
{/if}

<style>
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
</style>
