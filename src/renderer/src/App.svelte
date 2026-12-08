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

  onMount(async () => {
    const settings = await window.api.getSettings()
    sourceFolder = settings.sourceFolder
    if (sourceFolder) {
      images = await window.api.listImages()
    }
    loading = false
  })

  async function chooseFolder(): Promise<void> {
    const result = await window.api.chooseFolder()
    if (result.cancelled) {
      return
    }
    sourceFolder = result.folder
    images = result.images
  }
</script>

{#if loading}
  <div class="state">Chargement…</div>
{:else if !sourceFolder}
  <Welcome {chooseFolder} />
{:else}
  <MasonryGrid {images} onopen={(index) => (viewerIndex = index)} />
  {#if viewerIndex !== null}
    <FullscreenViewer {images} index={viewerIndex} onclose={() => (viewerIndex = null)} />
  {/if}
{/if}
