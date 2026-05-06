import { existsSync, readFileSync } from 'fs'
import type { ScanResult } from '@shared/types'
import { CONFIG_PATHS, ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanReplicate(): Promise<ScanResult> {
  // 1. Env vars
  for (const envVar of ENV_VARS.replicate) {
    const val = process.env[envVar]
    if (val && val.length > 10) {
      await storeKey('replicate', val)
      return { platform: 'replicate', source: 'env_var' }
    }
  }

  // 2. Config file
  for (const filePath of CONFIG_PATHS.replicate) {
    if (!existsSync(filePath)) continue
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      const token = parsed?.token ?? parsed?.api_token
      if (typeof token === 'string' && token.length > 10) {
        await storeKey('replicate', token)
        return { platform: 'replicate', source: 'config_file', configPath: filePath }
      }
    } catch {
      // continue
    }
  }

  return { platform: 'replicate', source: 'not_found' }
}
