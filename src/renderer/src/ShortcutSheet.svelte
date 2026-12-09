<script lang="ts">
  import { tick } from 'svelte'

  let { open, onclose }: { open: boolean; onclose: () => void } = $props()

  let sheet: HTMLElement | undefined = $state()
  let previousFocus: HTMLElement | null = null

  const isMac = !/Windows/.test(navigator.userAgent)
  const modifier = isMac ? '⌘' : 'Ctrl'
  const shift = isMac ? '⇧' : 'Maj'

  interface Shortcut {
    keys: string[]
    action: string
  }

  interface ShortcutGroup {
    title: string
    shortcuts: Shortcut[]
  }

  // Seuls les gestes réellement actifs sont listés : cette feuille ne doit rien
  // promettre qui ne fonctionne pas.
  const groups: ShortcutGroup[] = [
    {
      title: 'Grille',
      shortcuts: [
        { keys: [modifier, 'clic'], action: 'Ajouter ou retirer une œuvre de la sélection' },
        { keys: ['Entrée'], action: 'Ouvrir l’œuvre qui a le focus' },
        { keys: ['Échap'], action: 'Vider la sélection' }
      ]
    },
    {
      title: 'Plein écran',
      shortcuts: [
        { keys: ['←', '→'], action: 'Œuvre précédente ou suivante' },
        { keys: [modifier, shift, 'E'], action: 'Afficher ou masquer les informations' },
        { keys: ['F'], action: 'Ajouter ou retirer le coup de cœur' },
        { keys: ['Espace'], action: 'Lancer le diaporama' },
        { keys: ['Échap'], action: 'Fermer le panneau, puis la visionneuse' }
      ]
    },
    {
      title: 'Diaporama',
      shortcuts: [
        { keys: ['←', '→'], action: 'Changer d’œuvre' },
        { keys: ['Espace'], action: 'Arrêter le diaporama' },
        { keys: ['Échap'], action: 'Arrêter le diaporama' }
      ]
    }
  ]

  // La feuille reste montée pour pouvoir s'effacer. À l'ouverture, le focus
  // entre dans la feuille ; à la fermeture, il revient d'où il venait.
  $effect(() => {
    if (!open) {
      return
    }

    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    void tick().then(() => {
      if (open) {
        sheet?.focus()
      }
    })

    return () => {
      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  })
</script>

<dialog
  class="backdrop"
  class:closed={!open}
  open
  inert={!open}
  aria-modal="true"
  aria-labelledby="shortcuts-title"
  onpointerdown={(event) => {
    if (open && event.target === event.currentTarget) {
      onclose()
    }
  }}
>
  <div bind:this={sheet} class="sheet" tabindex="-1">
    <h2 id="shortcuts-title">Raccourcis</h2>

    {#each groups as group}
      <section class="group">
        <h3>{group.title}</h3>
        <dl>
          {#each group.shortcuts as shortcut}
            <div class="row">
              <dt>
                {#each shortcut.keys as key}
                  <kbd>{key}</kbd>
                {/each}
              </dt>
              <dd>{shortcut.action}</dd>
            </div>
          {/each}
        </dl>
      </section>
    {/each}

    <p class="footer"><kbd>{modifier}</kbd><kbd>H</kbd> referme cette feuille.</p>
  </div>
</dialog>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    width: 100%;
    max-width: none;
    height: 100%;
    max-height: none;
    margin: 0;
    padding: 24px;
    place-items: center;
    background: rgb(250 248 243 / 95%);
    border: 0;
    opacity: 1;
    visibility: visible;
    transition:
      opacity var(--dur-ui) var(--ease-settle),
      visibility 0s linear 0s;
  }

  .backdrop.closed {
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transition:
      opacity var(--dur-ui) var(--ease-settle),
      visibility 0s linear var(--dur-ui);
  }

  .sheet {
    width: min(520px, 100%);
    max-height: calc(100vh - 48px);
    overflow: auto;
    outline: none;
  }

  h2 {
    margin: 0 0 24px;
    font-family: var(--display);
    font-size: 26px;
    font-weight: 500;
    line-height: 1.15;
    letter-spacing: 0.01em;
    text-align: center;
  }

  .group + .group {
    margin-top: 22px;
  }

  h3 {
    margin: 0 0 8px;
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  dl {
    display: grid;
    gap: 7px;
    margin: 0;
  }

  .row {
    display: grid;
    grid-template-columns: 104px minmax(0, 1fr);
    gap: 16px;
    align-items: baseline;
  }

  dt {
    display: flex;
    gap: 4px;
    justify-content: flex-end;
  }

  dd {
    margin: 0;
    font-size: 13px;
    line-height: 1.4;
  }

  kbd {
    min-width: 22px;
    padding: 2px 6px;
    color: var(--ink);
    font-family: inherit;
    font-size: 11px;
    line-height: 1.3;
    text-align: center;
    background: #f3efe6;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
  }

  .footer {
    margin: 24px 0 0;
    padding-top: 14px;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
    border-top: 1px solid rgb(58 54 48 / 10%);
  }

  .footer kbd {
    margin: 0 2px;
  }
</style>
