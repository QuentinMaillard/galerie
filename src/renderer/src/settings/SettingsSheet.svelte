<script lang="ts">
  import { tick } from 'svelte'
  import {
    IMAGE_WIDTH_MAX,
    IMAGE_WIDTH_MIN,
    IMAGE_WIDTH_STEP,
    SLIDE_SECONDS_CHOICES
  } from '../../../shared/settings'
  import type { VaultSettings } from '../../../shared/settings'
  import {
    CONVENTIONAL_KEYS,
    baseFieldKind,
    cloneFieldSchema,
    defaultFieldSchema,
    labelError,
    planFieldSchemaUpdate,
    slugify
  } from '../../../shared/fields'
  import type {
    ConventionalFieldKey,
    FieldKind,
    FieldRename,
    FieldSchema,
    FieldSchemaUpdate
  } from '../../../shared/fields'

  import ShortcutList from '../ShortcutList.svelte'
  import FieldValuesDialog from './FieldValuesDialog.svelte'
  import type { CustomField } from '../../../shared/fields'
  import type { FieldValue } from '../../../shared/fieldValues'

  type CacheState = 'idle' | 'working' | 'done' | 'failed'

  let {
    open,
    vaultPath,
    settings,
    fieldSchema,
    error = null,
    cacheState,
    inert = false,
    onclose,
    onrebuild,
    onsave
  }: {
    open: boolean
    vaultPath: string | null
    settings: VaultSettings
    fieldSchema: FieldSchema
    error?: string | null
    cacheState: CacheState
    inert?: boolean
    onclose: () => void
    onrebuild: () => void
    onsave: (changes: {
      settings: VaultSettings
      schema: FieldSchema
      renames: FieldRename[]
    }) => Promise<{ settings: VaultSettings; schema: FieldSchema }>
  } = $props()

  let newLabel = $state('')
  let newKind = $state<FieldKind>('text')
  let addError = $state<string | null>(null)
  let saving = $state(false)
  let saveError = $state<string | null>(null)
  // Édition du vocabulaire d'un champ : la modale vit par-dessus la feuille et
  // applique ses changements tout de suite, hors du brouillon des réglages.
  let valuesField = $state<CustomField | null>(null)
  let fieldValues = $state<FieldValue[] | null>(null)
  let valuesError = $state<string | null>(null)
  let valuesNotice = $state<string | null>(null)
  // Libellés d'origine : le bouton « Réinitialiser » n'apparaît que s'ils ont
  // été changés.
  const defaults = defaultFieldSchema()

  // Tout se règle sur un brouillon : rien n'est écrit avant « Enregistrer »,
  // et Échap ferme sans rien appliquer, après confirmation si besoin.
  // svelte-ignore state_referenced_locally
  let draftSettings = $state<VaultSettings>({ ...settings })
  // svelte-ignore state_referenced_locally
  let draftSchema = $state<FieldSchema>(cloneFieldSchema(fieldSchema))

  let dirty = $derived(
    JSON.stringify(draftSettings) !== JSON.stringify(settings) ||
      JSON.stringify(draftSchema) !== JSON.stringify(fieldSchema)
  )

  let wasOpen = false
  $effect.pre(() => {
    if (open && !wasOpen) {
      draftSettings = { ...settings }
      draftSchema = cloneFieldSchema(fieldSchema)
      saveError = null
      addError = null
      closeValues()
    }
    wasOpen = open
  })

  // Échap est capté avant le raccourci global : fermer avec un brouillon
  // modifié demanderait de perdre des changements sans le dire. La feuille
  // décide seule de ce qu'Échap ferme ; App ne s'en mêle pas.
  $effect(() => {
    if (!open) {
      return
    }
    function onKeydown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || inert) {
        return
      }
      event.preventDefault()
      event.stopImmediatePropagation()
      // La modale des valeurs se ferme d'abord ; les réglages restent ouverts.
      if (valuesField) {
        closeValues()
        return
      }
      if (
        dirty &&
        !confirm(
          'Des modifications ne sont pas enregistrées. Fermer les réglages sans enregistrer ?'
        )
      ) {
        return
      }
      onclose()
    }
    window.addEventListener('keydown', onKeydown, true)
    return () => window.removeEventListener('keydown', onKeydown, true)
  })

  function defaultLabel(slug: string, fallback: string): string {
    return defaults.custom.find((field) => field.slug === slug)?.label ?? fallback
  }

  function resetCustomLabel(slug: string): void {
    const index = draftSchema.custom.findIndex((field) => field.slug === slug)
    if (index < 0) {
      return
    }
    const field = draftSchema.custom[index]
    draftSchema.custom[index] = { ...field, label: defaultLabel(slug, field.label) }
  }

  function resetConventionalLabel(key: ConventionalFieldKey): void {
    draftSchema.conventional[key] = {
      ...draftSchema.conventional[key],
      label: defaults.conventional[key].label
    }
  }

  function setConventionalLabel(key: ConventionalFieldKey, label: string): void {
    draftSchema.conventional[key] = { ...draftSchema.conventional[key], label }
  }

  function setConventionalHidden(key: ConventionalFieldKey, hidden: boolean): void {
    draftSchema.conventional[key] = { ...draftSchema.conventional[key], hidden }
  }

  function customLabelChanged(slug: string, current: string): boolean {
    return defaultLabel(slug, current) !== current
  }

  function updateLabel(slug: string, label: string): void {
    const index = draftSchema.custom.findIndex((field) => field.slug === slug)
    if (index < 0) {
      return
    }
    draftSchema.custom[index] = { ...draftSchema.custom[index], label }
  }

  function setHidden(slug: string, hidden: boolean): void {
    const index = draftSchema.custom.findIndex((field) => field.slug === slug)
    if (index < 0) {
      return
    }
    draftSchema.custom[index] = { ...draftSchema.custom[index], hidden }
  }

  function removeField(slug: string, label: string): void {
    if (!confirm(`Supprimer le champ « ${label} » ? Ses tags redeviendront libres.`)) {
      return
    }
    draftSchema.custom = draftSchema.custom.filter((field) => field.slug !== slug)
  }

  function addField(): void {
    const label = newLabel.trim()
    const slug = slugify(label)
    // Le libellé d'un champ existant fait foi pour son futur slug : la
    // collision se vérifie donc sur les slugs calculés, pas sur les anciens.
    // Un champ de base supprimé peut être recréé sous son ancien nom.
    const problem =
      labelError({ ...draftSchema, custom: [] }, label) ??
      (draftSchema.custom.some((field) => slugify(field.label) === slug)
        ? 'Un champ porte déjà ce nom.'
        : null)
    if (problem) {
      addError = problem
      return
    }
    // Un champ de base supprimé peut être recréé sous son ancien nom, mais pas
    // avec un autre type : la lecture le ramènerait de force à son type.
    const imposed = baseFieldKind(slug)
    if (imposed && imposed !== newKind) {
      addError = 'Le type de ce champ est imposé.'
      return
    }
    addError = null
    draftSchema.custom = [
      ...draftSchema.custom,
      {
        slug,
        label,
        kind: newKind,
        order: draftSchema.custom.length,
        hidden: false
      }
    ]
    newLabel = ''
    newKind = 'text'
  }

  // Les valeurs vivent dans les fichiers, pas dans le schéma : cette édition
  // s'applique immédiatement, sans passer par « Enregistrer les réglages ».
  async function openValues(field: CustomField): Promise<void> {
    if (!vaultPath) {
      return
    }
    valuesField = field
    fieldValues = null
    valuesError = null
    valuesNotice = null
    try {
      const loaded = await window.api.getFieldValues(vaultPath, field.slug)
      if (valuesField?.slug === field.slug) {
        fieldValues = loaded
      }
    } catch (cause) {
      if (valuesField?.slug === field.slug) {
        fieldValues = []
        valuesError = cause instanceof Error ? cause.message : 'Valeurs illisibles.'
      }
    }
  }

  async function editValue(from: string, to: string | null): Promise<string | null> {
    const field = valuesField
    if (!vaultPath || !field) {
      return 'Coffre introuvable.'
    }
    valuesNotice = null
    try {
      const result = await window.api.editFieldValue(vaultPath, field.slug, from, to)
      fieldValues = result.values
      if (result.failed > 0) {
        valuesNotice =
          result.failed === 1
            ? '1 œuvre n’a pas pu être modifiée.'
            : `${result.failed} œuvres n’ont pas pu être modifiées.`
      } else if (result.updated === 0) {
        valuesNotice = 'Aucune œuvre ne portait cette valeur.'
      }
      return null
    } catch (cause) {
      return cause instanceof Error ? cause.message : 'Correction impossible.'
    }
  }

  function closeValues(): void {
    valuesField = null
    fieldValues = null
    valuesError = null
    valuesNotice = null
  }

  function setSlideshow(seconds: number): void {
    draftSettings = { ...draftSettings, slideshowSeconds: seconds }
  }

  function setImageWidth(width: number): void {
    draftSettings = { ...draftSettings, imageWidth: width }
  }

  function messageOf(cause: unknown, fallback: string): string {
    return cause instanceof Error ? cause.message : fallback
  }

  async function save(): Promise<void> {
    if (saving || !dirty) {
      return
    }
    saveError = null
    let update: FieldSchemaUpdate
    try {
      update = planFieldSchemaUpdate(fieldSchema, draftSchema)
    } catch (cause) {
      saveError = messageOf(cause, 'Schéma invalide.')
      return
    }
    if (
      update.renames.length > 0 &&
      !confirm(
        'Renommer un champ mettra à jour son préfixe sur les fichiers concernés. Continuer ?'
      )
    ) {
      return
    }
    saving = true
    try {
      const saved = await onsave({
        settings: { ...draftSettings },
        schema: update.schema,
        renames: update.renames
      })
      draftSettings = { ...saved.settings }
      draftSchema = cloneFieldSchema(saved.schema)
    } catch (cause) {
      saveError = messageOf(cause, 'Réglages non enregistrés.')
    } finally {
      saving = false
    }
  }

  let sheet: HTMLElement | undefined = $state()
  let previousFocus: HTMLElement | null = null

  function formatSeconds(seconds: number): string {
    return `${String(seconds).replace('.', ',')} s`
  }

  // Même tenue que la feuille des raccourcis : montée en permanence pour
  // pouvoir s'effacer, focus pris à l'ouverture et rendu à la fermeture.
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
  inert={inert || !open}
  aria-modal="true"
  aria-labelledby="settings-title"
>
  <div bind:this={sheet} class="sheet" tabindex="-1">
    <header class="head">
      <h2 id="settings-title">Réglages</h2>
      <div class="dismiss">
        <span class="escape"><kbd>Échap</kbd> ferme sans enregistrer, après confirmation</span>
      </div>
    </header>

    <section class="group">
      <h3>Diaporama</h3>
      <p class="hint">Durée d’affichage de chaque œuvre.</p>
      <div class="choices" role="radiogroup" aria-label="Durée d’affichage de chaque œuvre">
        {#each SLIDE_SECONDS_CHOICES as seconds}
          <label class="choice">
            <input
              type="radio"
              name="slide-seconds"
              value={seconds}
              checked={draftSettings.slideshowSeconds === seconds}
              onchange={() => setSlideshow(seconds)}
            />
            <span>{formatSeconds(seconds)}</span>
          </label>
        {/each}
      </div>
    </section>

    <section class="group">
      <h3>Taille des images</h3>
      <div class="slider-row">
        <input
          type="range"
          min={IMAGE_WIDTH_MIN}
          max={IMAGE_WIDTH_MAX}
          step={IMAGE_WIDTH_STEP}
          value={draftSettings.imageWidth}
          aria-label="Taille des images"
          aria-valuetext={`${draftSettings.imageWidth} pixels`}
          oninput={(event) => setImageWidth(Number(event.currentTarget.value))}
        />
        <span class="slider-value">{draftSettings.imageWidth} px</span>
      </div>
      <p class="hint">La grille et la timeline suivront après enregistrement.</p>
    </section>

    <section class="group">
      <h3>Champs</h3>
      <p class="hint">
        Le libellé vit dans ce coffre ; les valeurs, elles, restent dans les
        fichiers. Un champ supprimé laisse ses tags libres.
      </p>

      <h4 class="field-group-title">Custom</h4>
      <ul class="field-list">
        {#each draftSchema.custom as field (field.slug)}
          <li class="field-row">
            <input
              class="field-label"
              type="text"
              value={field.label}
              aria-label={`Libellé de ${field.label}`}
              oninput={(event) => updateLabel(field.slug, event.currentTarget.value)}
            />
            <span class="field-kind">
              {field.kind === 'boolean' ? 'Case à cocher' : 'Texte'}
            </span>
            {#if field.kind === 'text'}
              <button
                type="button"
                class="field-values"
                title={`Valeurs de ${field.label}`}
                aria-label={`Éditer les valeurs de ${field.label}`}
                onclick={() => void openValues({ ...field })}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M2.5 2.5h5.2l5.8 5.8-5.2 5.2-5.8-5.8z" />
                  <circle cx="5.1" cy="5.1" r="0.9" />
                </svg>
              </button>
            {/if}
            <label class="field-visible">
              <input
                type="checkbox"
                checked={!field.hidden}
                onchange={(event) => setHidden(field.slug, !event.currentTarget.checked)}
              />
              visible
            </label>
            {#if customLabelChanged(field.slug, field.label)}
              <button
                type="button"
                class="field-remove"
                onclick={() => resetCustomLabel(field.slug)}
              >
                Réinitialiser
              </button>
            {/if}
            <button
              type="button"
              class="field-remove"
              onclick={() => removeField(field.slug, field.label)}
            >
              Supprimer
            </button>
          </li>
        {/each}
      </ul>

      <div class="field-add">
        <input
          class="field-label"
          type="text"
          placeholder="Nouveau champ"
          aria-label="Nom du nouveau champ"
          bind:value={newLabel}
          onkeydown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addField()
            }
          }}
        />
        <select bind:value={newKind} aria-label="Type du nouveau champ">
          <option value="text">Texte</option>
          <option value="boolean">Case à cocher</option>
        </select>
        <button type="button" class="action" onclick={addField}>Ajouter</button>
      </div>
      {#if addError}
        <p class="error" role="alert">{addError}</p>
      {/if}

      <h4 class="field-group-title base">Base</h4>
      <ul class="field-list conventional">
        {#each CONVENTIONAL_KEYS as key (key)}
          {@const conventional = draftSchema.conventional[key]}
          <li class="field-row">
            <input
              class="field-label"
              type="text"
              value={conventional.label}
              aria-label={`Libellé de ${conventional.label}`}
              oninput={(event) => setConventionalLabel(key, event.currentTarget.value)}
            />
            <span class="field-kind">Base</span>
            <label class="field-visible">
              <input
                type="checkbox"
                checked={!conventional.hidden}
                onchange={(event) =>
                  setConventionalHidden(key, !event.currentTarget.checked)}
              />
              visible
            </label>
            {#if conventional.label !== defaults.conventional[key].label}
              <button
                type="button"
                class="field-remove"
                onclick={() => resetConventionalLabel(key)}
              >
                Réinitialiser
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    </section>

    <section class="group">
      <h3>Vignettes</h3>
      <p class="hint">
        Si une image s’affiche mal, reconstruisez les vignettes. Les fichiers d’origine ne sont
        jamais modifiés.
      </p>
      <div class="action-row">
        <button
          type="button"
          class="action"
          disabled={cacheState === 'working'}
          onclick={onrebuild}
        >
          {cacheState === 'working' ? 'Reconstruction…' : 'Reconstruire les vignettes'}
        </button>
        {#if cacheState === 'done'}
          <span class="status" role="status">Cache reconstruit.</span>
        {/if}
        {#if cacheState === 'failed'}
          <span class="status failed" role="alert">Reconstruction impossible.</span>
        {/if}
      </div>
    </section>

    <section class="group">
      <h3>Raccourcis clavier</h3>
      <ShortcutList />
    </section>

    {#if error}
      <p class="error" role="alert">{error}</p>
    {/if}

    <footer class="save-bar">
      {#if saveError}
        <p class="error save-error" role="alert">{saveError}</p>
      {/if}
      <div class="save-row">
        <span class="save-state" role="status">
          {dirty ? 'Modifications non enregistrées' : 'À jour'}
        </span>
        <button
          type="button"
          class="action primary"
          disabled={!dirty || saving}
          onclick={() => void save()}
        >
          {saving ? 'Enregistrement…' : 'Enregistrer les réglages'}
        </button>
      </div>
    </footer>
  </div>
</dialog>

{#if valuesField}
  <FieldValuesDialog
    field={valuesField}
    values={fieldValues}
    error={valuesError}
    notice={valuesNotice}
    onedit={editValue}
    onclose={closeValues}
  />
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 19;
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

  .head {
    position: relative;
    margin-bottom: 24px;
  }

  h2 {
    margin: 0;
    font-family: var(--display);
    font-size: 26px;
    font-weight: 500;
    line-height: 1.15;
    letter-spacing: 0.01em;
    text-align: center;
  }

  .dismiss {
    position: absolute;
    top: 0;
    right: 0;
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .escape {
    color: var(--muted);
    font-size: 11px;
  }

  .escape kbd {
    padding: 1px 4px;
    color: var(--ink);
    font-family: inherit;
    font-size: 10px;
    background: #f3efe6;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
  }

  .group + .group {
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid rgb(58 54 48 / 10%);
  }

  h3 {
    margin: 0 0 8px;
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .hint {
    margin: 0 0 10px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.5;
  }

  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .choice {
    display: inline-flex;
  }

  .choice input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .choice span {
    display: inline-block;
    min-width: 52px;
    padding: 4px 10px;
    color: var(--muted);
    font-size: 12px;
    text-align: center;
    background: none;
    border: 1px solid rgb(58 54 48 / 14%);
    border-radius: 3px;
    cursor: pointer;
    transition:
      color var(--dur-touch) var(--ease-settle),
      border-color var(--dur-touch) var(--ease-settle);
  }

  .choice input:checked + span {
    color: var(--ink);
    border-color: rgb(58 54 48 / 45%);
  }

  .choice input:focus-visible + span {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .slider-row {
    display: flex;
    gap: 14px;
    align-items: center;
  }

  .slider-row input[type='range'] {
    flex: 1;
    min-width: 0;
    accent-color: var(--ink);
  }

  .slider-value {
    min-width: 52px;
    color: var(--muted);
    font-size: 12px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .action-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: baseline;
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
    transition: border-color var(--dur-touch) var(--ease-settle);
  }

  .action:hover:not(:disabled) {
    border-color: rgb(58 54 48 / 50%);
  }

  .action:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .action:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .status {
    color: var(--muted);
    font-size: 12px;
  }

  .status.failed {
    color: var(--ink);
  }

  .field-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
  }

  .field-list.conventional {
    margin-top: 0;
    padding-top: 0;
    border-top: 0;
  }

  .field-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
  }

  .field-label,
  .field-add select {
    min-width: 0;
    flex: 1 1 140px;
    padding: 3px 0;
    color: var(--ink);
    font-family: inherit;
    font-size: 13px;
    background: none;
    border: 0;
    border-bottom: 1px solid rgb(58 54 48 / 16%);
    outline: none;
  }

  .field-add select {
    flex: 0 0 auto;
  }

  .field-label:focus,
  .field-add select:focus {
    border-bottom-color: rgb(58 54 48 / 45%);
  }

  .field-kind {
    color: var(--muted);
    font-size: 11px;
  }

  .field-values {
    display: grid;
    padding: 2px;
    color: var(--muted);
    background: none;
    border: 0;
    border-radius: 3px;
    cursor: pointer;
    place-items: center;
  }

  .field-values:hover {
    color: var(--ink);
  }

  .field-values:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 1px;
  }

  .field-values svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: currentcolor;
    stroke-linejoin: round;
    stroke-width: 1.2;
  }

  .field-values circle {
    fill: currentcolor;
    stroke: none;
  }

  .field-visible {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    color: var(--muted);
    font-size: 11px;
    cursor: pointer;
  }

  .field-remove {
    padding: 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 11px;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .field-remove:hover {
    color: var(--ink);
  }

  .field-group-title {
    margin: 14px 0 8px;
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
  }

  .field-group-title.base {
    margin-top: 20px;
  }

  .save-bar {
    position: sticky;
    bottom: -24px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 28px;
    padding: 12px 0 24px;
    background: rgb(250 248 243 / 97%);
    border-top: 1px solid rgb(58 54 48 / 10%);
  }

  .save-row {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: flex-end;
  }

  .save-state {
    color: var(--muted);
    font-size: 11px;
  }

  .save-error {
    margin: 0;
    text-align: left;
  }

  .action.primary {
    border-color: rgb(58 54 48 / 50%);
  }

  .field-add {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .error {
    margin: 12px 0 0;
    color: var(--ink);
    font-size: 12px;
    text-align: center;
  }
</style>
