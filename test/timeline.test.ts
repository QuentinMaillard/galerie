import { describe, it, expect } from 'vitest'
import { buildTimeline, sortByAddedAt } from '../src/renderer/src/timeline/grouping'
import type { ImageEntry } from '../src/shared/types'

function entry(id: string, addedAt: number): ImageEntry {
  return {
    id,
    name: `${id}.jpg`,
    relativePath: `${id}.jpg`,
    width: 100,
    height: 100,
    thumbUrl: `thumb://${id}`,
    fullUrl: `image://${id}`,
    addedAt
  }
}

// Dates locales : les groupes suivent le calendrier de la machine, pas UTC.
function time(year: number, month: number, day: number): number {
  return new Date(year, month - 1, day, 12).getTime()
}

describe('sortByAddedAt', () => {
  it('trie de la plus récente à la plus ancienne sans modifier la liste reçue', () => {
    const images = [
      entry('old', time(2024, 3, 2)),
      entry('new', time(2026, 11, 20)),
      entry('middle', time(2025, 1, 4))
    ]

    expect(sortByAddedAt(images).map((image) => image.id)).toEqual([
      'new',
      'middle',
      'old'
    ])
    expect(images.map((image) => image.id)).toEqual(['old', 'new', 'middle'])
  })

  it('relègue les dates inconnues en fin de liste', () => {
    const images = [
      entry('unknown', Number.NaN),
      entry('dated', time(2026, 1, 1))
    ]

    expect(sortByAddedAt(images).map((image) => image.id)).toEqual([
      'dated',
      'unknown'
    ])
  })
})

describe('buildTimeline', () => {
  it('groupe par mois et par année, du plus récent au plus ancien', () => {
    const timeline = buildTimeline([
      entry('nov-2026-old', time(2026, 11, 3)),
      entry('dec-2025', time(2025, 12, 18)),
      entry('nov-2026-new', time(2026, 11, 28))
    ])

    expect(timeline.months.map((month) => month.label)).toEqual([
      'Novembre 2026',
      'Décembre 2025'
    ])
    expect(
      timeline.months[0].entries.map((timelineEntry) => timelineEntry.image.id)
    ).toEqual(['nov-2026-new', 'nov-2026-old'])
  })

  it('attribue à chaque vignette l’index de la liste triée', () => {
    const timeline = buildTimeline([
      entry('a', time(2026, 11, 3)),
      entry('b', time(2026, 11, 28)),
      entry('c', time(2025, 12, 18))
    ])

    expect(timeline.images.map((image) => image.id)).toEqual(['b', 'a', 'c'])
    expect(
      timeline.months.flatMap((month) =>
        month.entries.map((timelineEntry) => timelineEntry.index)
      )
    ).toEqual([0, 1, 2])
  })

  it('sépare deux années qui partagent le même mois', () => {
    const timeline = buildTimeline([
      entry('nov-2025', time(2025, 11, 10)),
      entry('nov-2026', time(2026, 11, 10))
    ])

    expect(timeline.months.map((month) => month.key)).toEqual([
      '2026-11',
      '2025-11'
    ])
  })

  it('regroupe les dates inconnues dans un dernier groupe', () => {
    const timeline = buildTimeline([
      entry('unknown', Number.NaN),
      entry('dated', time(2026, 5, 1))
    ])

    expect(timeline.months.map((month) => month.label)).toEqual([
      'Mai 2026',
      'Date inconnue'
    ])
    expect(timeline.months[1].entries[0].index).toBe(1)
  })

  it('traite une date hors plage comme inconnue', () => {
    const timeline = buildTimeline([
      entry('overflow', 1e20),
      entry('dated', time(2026, 5, 1))
    ])

    expect(timeline.months.map((month) => month.label)).toEqual([
      'Mai 2026',
      'Date inconnue'
    ])
    expect(timeline.images.map((image) => image.id)).toEqual(['dated', 'overflow'])
  })

  it('ne produit aucun groupe pour une collection vide', () => {
    expect(buildTimeline([])).toEqual({ images: [], months: [] })
  })
})
