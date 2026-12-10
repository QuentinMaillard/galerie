import { describe, expect, it, vi } from 'vitest'
import { EditableDraft } from '../src/renderer/src/editing/editableDraft.svelte'
import type { EditableDraftOptions } from '../src/renderer/src/editing/editableDraft.svelte'

function makeDraft(overrides: Partial<EditableDraftOptions> = {}) {
  let value = 'initial'
  const oncommit = vi.fn(async () => {})
  const blur = vi.fn()
  const instance = new EditableDraft({
    value: () => value,
    disabled: () => false,
    oncommit,
    blur,
    errorLabel: 'Champ non enregistré',
    ...overrides
  })
  return {
    instance,
    oncommit,
    blur,
    setValue: (next: string) => {
      value = next
    }
  }
}

describe('EditableDraft', () => {
  it('part de la valeur du parent', () => {
    const { instance } = makeDraft()
    expect(instance.draft).toBe('initial')
    expect(instance.dirty).toBe(false)
    expect(instance.hintsVisible).toBe(false)
  })

  it('suit la valeur du parent tant que rien n’a été saisi', () => {
    const { instance, setValue } = makeDraft()
    setValue('métadonnées lues')
    instance.sync()
    expect(instance.draft).toBe('métadonnées lues')
  })

  it('protège une saisie réelle des lectures tardives', () => {
    const { instance, setValue } = makeDraft()
    instance.draft = 'ma saisie'
    instance.touch()
    expect(instance.dirty).toBe(true)
    setValue('métadonnées lues')
    instance.sync()
    expect(instance.draft).toBe('ma saisie')
  })

  it('enregistre une saisie modifiée puis la considère propre', async () => {
    const { instance, oncommit } = makeDraft()
    instance.draft = 'nouveau'
    instance.touch()

    await instance.commit()

    expect(oncommit).toHaveBeenCalledWith('nouveau')
    expect(instance.dirty).toBe(false)
    expect(instance.failed).toBe(false)
  })

  it('n’enregistre ni une valeur inchangée ni un champ désactivé', async () => {
    const { instance, oncommit } = makeDraft()
    await instance.commit()
    expect(oncommit).not.toHaveBeenCalled()

    const disabled = makeDraft({ disabled: () => true })
    disabled.instance.draft = 'nouveau'
    disabled.instance.touch()
    await disabled.instance.commit()
    expect(disabled.oncommit).not.toHaveBeenCalled()
  })

  it('garde la saisie et signale l’échec, puis permet de réessayer', async () => {
    const failure = new Error('écriture refusée')
    const oncommit = vi
      .fn<(value: string) => Promise<void>>()
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce(undefined)
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { instance } = makeDraft({ oncommit })
    instance.draft = 'nouveau'
    instance.touch()

    await instance.commit()

    expect(instance.failed).toBe(true)
    expect(instance.draft).toBe('nouveau')
    expect(consoleError).toHaveBeenCalledWith('Champ non enregistré', failure)

    await instance.commit(true)

    expect(instance.failed).toBe(false)
    expect(instance.dirty).toBe(false)
    consoleError.mockRestore()
  })

  it('annule la saisie et rend le focus', () => {
    const { instance, blur } = makeDraft()
    instance.draft = 'brouillon'
    instance.touch()
    instance.focused = true

    instance.cancel()

    expect(instance.draft).toBe('initial')
    expect(instance.dirty).toBe(false)
    expect(instance.failed).toBe(false)
    expect(blur).toHaveBeenCalledOnce()
  })

  it('Échap annule sans laisser remonter l’événement', () => {
    const { instance } = makeDraft()
    instance.draft = 'brouillon'
    instance.touch()
    const event = {
      key: 'Escape',
      preventDefault: vi.fn(),
      stopPropagation: vi.fn()
    } as unknown as KeyboardEvent

    instance.onkeydown(event)

    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(event.stopPropagation).toHaveBeenCalledOnce()
    expect(instance.draft).toBe('initial')
  })
})
