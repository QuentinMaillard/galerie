<script lang="ts">
  let { chooseFolder }: { chooseFolder: () => void } = $props()
</script>

<div class="welcome">
  <h1>Galerie</h1>
  <p>Choisissez le dossier où se trouvent vos œuvres.</p>
  <button onclick={chooseFolder}>Choisir un dossier</button>
</div>
