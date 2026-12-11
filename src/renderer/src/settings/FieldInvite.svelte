<script lang="ts">
  let {
    prefixes,
    onclose
  }: {
    // Préfixes inconnus repérés dans les tags du coffre.
    prefixes: readonly string[]
    onclose: (adopted: readonly string[]) => void
  } = $props()

  // svelte-ignore state_referenced_locally
  let selected = $state<Set<string>>(new Set(prefixes))

  function toggle(prefix: string): void {
    const next = new Set(selected)
    if (next.has(prefix)) {
      next.delete(prefix)
    } else {
      next.add(prefix)
    }
    selected = next
  }
</script>

<dialog class="backdrop" open aria-modal="true" aria-labelledby="field-invite-title">
  <div class="sheet">
    <h2 id="field-invite-title">Des champs pour ce coffre</h2>
    <p class="hint">
      Collection, Mouvement, Type et Vu en vrai sont déjà des champs custom :
      leurs valeurs sont enregistrées comme tags préfixés dans les métadonnées
      de chaque image.
    </p>
    <p class="hint">
      Vous semblez aussi utiliser un préfixe de tag qui ne correspond à aucun
      champ. Voulez-vous en faire un champ spécial ? La valeur restera stockée
      sous forme de tag dans les métadonnées ; ici, vous ne choisissez que son
      nom et sa visibilité.
    </p>

    <ul class="prefixes">
      {#each prefixes as prefix (prefix)}
        <li>
          <label>
            <input
              type="checkbox"
              checked={selected.has(prefix)}
              onchange={() => toggle(prefix)}
            />
            <span>{prefix}/…</span>
          </label>
        </li>
      {/each}
    </ul>

    <p class="hint note">
      Un refus est mémorisé, et la conversion reste possible plus tard depuis les
      réglages.
    </p>

    <div class="actions">
      <button type="button" class="action" onclick={() => onclose([])}>Plus tard</button>
      <button type="button" class="action primary" onclick={() => onclose([...selected])}>
        Adopter la sélection
      </button>
    </div>
  </div>
</dialog>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 21;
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
  }

  .sheet {
    width: min(440px, 100%);
    padding: 24px;
    background: var(--paper);
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 4px;
  }

  h2 {
    margin: 0 0 12px;
    font-family: var(--display);
    font-size: 22px;
    font-weight: 500;
    text-align: center;
  }

  .hint {
    margin: 0 0 16px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
  }

  .prefixes {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
  }

  .note {
    margin: 0 0 16px;
    font-size: 11px;
  }

  .prefixes label {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 13px;
    cursor: pointer;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }

  .action {
    padding: 4px 12px;
    color: var(--ink);
    font-family: inherit;
    font-size: 12px;
    background: none;
    border: 1px solid rgb(58 54 48 / 22%);
    border-radius: 3px;
    cursor: pointer;
  }

  .action.primary {
    border-color: rgb(58 54 48 / 50%);
  }

  .action:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }
</style>
