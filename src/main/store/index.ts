import { app } from 'electron'
import { join, dirname } from 'path'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import type { AppPrefs } from '@shared/types'

const DEFAULT_PREFS: AppPrefs = {
  refreshIntervalMs: 300_000,  // 5 minutes
  scanOnStartup: true,
  notifications: false,
  manualPlatforms: [],
  lastScanTime: 0,
}

function getPrefsPath(): string {
  const userData = app.getPath('userData')
  return join(userData, 'prefs.json')
}

export function getPrefs(): AppPrefs {
  const filePath = getPrefsPath()
  if (!existsSync(filePath)) return { ...DEFAULT_PREFS }

  try {
    const raw = readFileSync(filePath, 'utf-8')
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function setPrefs(partial: Partial<AppPrefs>): AppPrefs {
  const current = getPrefs()
  const updated = { ...current, ...partial }
  const filePath = getPrefsPath()
  const dir = dirname(filePath)

  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  writeFileSync(filePath, JSON.stringify(updated, null, 2), 'utf-8')
  return updated
}
