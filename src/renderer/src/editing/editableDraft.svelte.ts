export interface EditableDraftOptions {
  // Valeur du fichier, lue à chaque fois : le parent peut la remplacer pendant
  // que le champ est affiché.
  value: () => string
  disabled: () => boolean
  oncommit: (value: string) => Promise<void>
  blur: () => void
  // Message journalisé quand l'enregistrement échoue.
  errorLabel: string
}

// Brouillon d'un champ texte : il ne suit la valeur du parent qu'à
// l'initialisation et tant qu'aucune saisie réelle n'a eu lieu. Un échec
// d'enregistrement garde le texte tapé et propose de réessayer.
export class EditableDraft {
  draft = $state('')
  focused = $state(false)
  failed = $state(false)
  dirty = $state(false)
  readonly #options: EditableDraftOptions

  constructor(options: EditableDraftOptions) {
    this.#options = options
    this.draft = options.value()
  }

  get hintsVisible(): boolean {
    return this.focused || this.dirty || this.failed
  }

  // À appeler dans un $effect : une lecture tardive des métadonnées ne doit
  // pas écraser une saisie en cours.
  sync = (): void => {
    if (!this.dirty) {
      this.draft = this.#options.value()
    }
  }

  touch = (): void => {
    this.failed = false
    this.dirty = this.draft !== this.#options.value()
  }

  commit = async (force = false): Promise<void> => {
    if (this.#options.disabled() || (!force && this.draft === this.#options.value())) {
      return
    }
    const submitted = this.draft
    this.failed = false
    try {
      await this.#options.oncommit(submitted)
      // Le parent peut avoir réécrit le brouillon pendant l'attente.
      if (this.draft === submitted) {
        this.dirty = false
      }
    } catch (error) {
      console.error(this.#options.errorLabel, error)
      this.failed = true
    }
  }

  validate = async (): Promise<void> => {
    await this.commit()
    if (!this.failed) {
      this.#options.blur()
    }
  }

  cancel = (): void => {
    this.draft = this.#options.value()
    this.dirty = false
    this.failed = false
    this.#options.blur()
  }

  onkeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Enter') {
      event.preventDefault()
      void this.validate()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      this.cancel()
    }
  }
}
