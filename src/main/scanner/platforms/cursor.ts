import { existsSync } from 'fs'
import type { ScanResult } from '@shared/types'
import { CONFIG_PATHS } from '../paths'

export async function scanCursor(): Promise<ScanResult> {
  // Cursor has no public API key — detect installation only
  for (const dirPath of CONFIG_PATHS.cursor) {
    if (existsSync(dirPath)) {
      return {
        platform: 'cursor',
        source: 'config_file',
        configPath: dirPath,
      }
    }
  }

  return { platform: 'cursor', source: 'not_found' }
}
