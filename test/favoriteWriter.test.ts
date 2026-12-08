import { describe, it, expect } from 'vitest'
import { FavoriteWriter } from '../src/renderer/src/favorites/favoriteWriter'

function deferred() {
  let resolve!: () => void
  let reject!: (error: unknown) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('FavoriteWriter', () => {
  it('n’écrit qu’une valeur à la fois et ne garde que la dernière', async () => {
    const calls: boolean[] = []
    const persisted: boolean[] = []
    const first = deferred()
    const writer = new FavoriteWriter(
      async (_id, favorite) => {
        calls.push(favorite)
        if (calls.length === 1) {
          await first.promise
        }
      },
      (_id, favorite) => persisted.push(favorite)
    )

    const initial = writer.set('a', true)
    const final = writer.set('a', false)
    expect(calls).toEqual([true])

    first.resolve()
    await Promise.all([initial, final])
    expect(calls).toEqual([true, false])
    expect(persisted).toEqual([true, false])
  })

  it('retient le dernier succès même si la bascule suivante échoue', async () => {
    const failure = new Error('écriture refusée')
    const persisted: boolean[] = []
    const writer = new FavoriteWriter(
      async (_id, favorite) => {
        if (!favorite) {
          throw failure
        }
      },
      (_id, favorite) => persisted.push(favorite)
    )

    await expect(writer.set('a', true)).resolves.toBeUndefined()
    await expect(writer.set('a', false)).rejects.toBe(failure)
    expect(persisted).toEqual([true])
  })

  it('propage l’échec quand aucune bascule plus récente n’attend', async () => {
    const failure = new Error('écriture refusée')
    const writer = new FavoriteWriter(async () => Promise.reject(failure))

    await expect(writer.set('a', true)).rejects.toBe(failure)
  })

  it('ignore l’échec d’une valeur déjà remplacée', async () => {
    const first = deferred()
    let calls = 0
    const writer = new FavoriteWriter(async () => {
      calls++
      if (calls === 1) {
        await first.promise
      }
    })

    const stale = writer.set('a', true)
    const current = writer.set('a', false)
    first.reject(new Error('écriture refusée'))

    await expect(Promise.all([stale, current])).resolves.toEqual([undefined, undefined])
    expect(calls).toBe(2)
  })

  it('sépare les files par œuvre', async () => {
    const calls: string[] = []
    const writer = new FavoriteWriter(async (id) => {
      calls.push(id)
    })

    await Promise.all([writer.set('a', true), writer.set('b', true)])

    expect(calls.sort()).toEqual(['a', 'b'])
  })
})
