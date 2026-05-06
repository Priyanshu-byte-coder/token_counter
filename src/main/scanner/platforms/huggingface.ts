import { existsSync, readFileSync } from 'fs'
import type { ScanResult } from '@shared/types'
import { CONFIG_PATHS, ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanHuggingFace(): Promise<ScanResult> {
  // 1. Check env vars
  for (const envVar of ENV_VARS.huggingface) {
    const val = process.env[envVar]
    if (val && val.length > 10) {
      await storeKey('huggingface', val)
      return { platform: 'huggingface', source: 'env_var' }
    }
  }

  // 2. Check token file (plain text, not JSON)
  for (const filePath of CONFIG_PATHS.huggingface) {
    if (!existsSync(filePath)) continue
    try {
      const raw = readFileSync(filePath, 'utf-8').trim()
      if (raw.length > 10) {
        await storeKey('huggingface', raw)
        return { platform: 'huggingface', source: 'config_file', configPath: filePath }
      }
    } catch {
      // continue
    }
  }

  return { platform: 'huggingface', source: 'not_found' }
}
