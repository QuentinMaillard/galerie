import { app } from 'electron'
import { join } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import type { Settings } from '../shared/types'

const DEFAULTS: Settings = { sourceFolder: null }

function configPath(): string {
  return join(app.getPath('userData'), 'config.json')
}

export function loadSettings(): Settings {
  try {
    const raw = readFileSync(configPath(), 'utf8')
    const parsed = JSON.parse(raw) as Partial<Settings>
    return { ...DEFAULTS, ...parsed }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(settings: Settings): void {
  const dir = join(app.getPath('userData'))
  mkdirSync(dir, { recursive: true })

  const target = configPath()
  const tmp = join(dir, '.config.json.tmp')
  writeFileSync(tmp, JSON.stringify(settings, null, 2), 'utf8')
  renameSync(tmp, target)
}
