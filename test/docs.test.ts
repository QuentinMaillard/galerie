import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = join(root, 'docs')
const gestionDir = join(root, '_gestion')

function readText(path: string): string {
  return readFileSync(path, 'utf8')
}

function markdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return markdownFiles(path)
    return entry.isFile() && entry.name.endsWith('.md') ? [path] : []
  })
}

function frontmatterValue(text: string, key: string): string | null {
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/)
  if (!frontmatter) return null
  const line = frontmatter[1].split('\n').find((candidate) => candidate.startsWith(`${key}:`))
  if (!line) return null
  return line.slice(key.length + 1).trim().replace(/^["']|["']$/g, '')
}

function kanbanColumns(): string[] {
  const lines = readText(join(gestionDir, 'pilotage', 'tickets.base')).split('\n')
  const start = lines.findIndex((line) => /^\s*groupOrder:\s*$/.test(line))
  if (start === -1) throw new Error('_gestion/pilotage/tickets.base : groupOrder introuvable')

  const columns: string[] = []
  for (const line of lines.slice(start + 1)) {
    const match = line.match(/^\s+-\s+(.+)$/)
    if (!match) break
    columns.push(match[1].trim())
  }
  return columns
}

describe('documents du dépôt', () => {
  it('ne porte que des statuts connus du tableau', () => {
    const columns = kanbanColumns()
    const ticketDir = join(gestionDir, 'pilotage', 'tickets')
    const tickets = readdirSync(ticketDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => entry.name)

    const unknown = tickets.flatMap((name) => {
      const status = frontmatterValue(readText(join(ticketDir, name)), 'status')
      return status !== null && !columns.includes(status) ? [`${name} → ${status}`] : []
    })

    expect(unknown, `statuts hors groupOrder : ${unknown.join(', ')}`).toEqual([])
  })

  it('résout chaque wikilink de la documentation', () => {
    const files = [...markdownFiles(docsDir), ...markdownFiles(gestionDir)]
    const knownNames = new Set(files.map((file) => basename(file, extname(file))))

    const broken = files.flatMap((file) => {
      const content = readText(file)
      const targets = Array.from(content.matchAll(/\[\[([^\]]+)\]\]/g), (match) => match[1])
      return targets
        .map((target) => target.split('|')[0].split('#')[0].trim())
        .filter((target) => target.length > 0)
        .filter((target) => {
          if (target.includes('/') || target.endsWith('.md') || target.endsWith('.base')) {
            const roots = [root, docsDir, gestionDir, join(gestionDir, 'pilotage')]
            return !roots.flatMap((base) => [join(base, target), join(base, `${target}.md`)]).some(existsSync)
          }
          return !knownNames.has(target)
        })
        .map((target) => `${file} → ${target}`)
    })

    expect(broken, `liens non résolus : ${broken.join(', ')}`).toEqual([])
  })

  it('garde le router AGENTS.md sous 60 lignes', () => {
    const lines = readText(join(root, 'AGENTS.md')).split('\n').length

    expect(lines).toBeLessThanOrEqual(60)
  })

  it('ne laisse aucun chemin de documentation hérité', () => {
    const legacy = [
      'docs/workflow.md',
      'docs/tickets',
      'docs/epics',
      'docs/templates',
      'docs/comptes-rendus',
      'docs/grammaire-animations.md',
      'specs.md',
    ]
    const files = [
      ...markdownFiles(docsDir),
      ...markdownFiles(gestionDir),
      join(gestionDir, 'pilotage', 'tickets.base'),
      join(gestionDir, 'pilotage', 'epics.base'),
      join(root, 'README.md'),
    ]

    const found = files.flatMap((file) =>
      legacy
        .filter((path) => readText(file).includes(path))
        .map((path) => `${file} → ${path}`),
    )

    expect(found, `chemins hérités : ${found.join(', ')}`).toEqual([])
  })
})
