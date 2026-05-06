import { existsSync, readFileSync } from 'fs'
import type { ScanResult } from '@shared/types'
import { CONFIG_PATHS, ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanGemini(): Promise<ScanResult> {
  // 1. Check env vars
  for (const envVar of ENV_VARS.gemini) {
    const val = process.env[envVar]
    if (val && val.length > 20) {
      await storeKey('gemini', val)
      return { platform: 'gemini', source: 'env_var' }
    }
  }

  // 2. Check gcloud application default credentials
  for (const filePath of CONFIG_PATHS.gemini) {
    if (!existsSync(filePath)) continue
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      // ADC file has client_id, client_secret, refresh_token (OAuth)
      // or service account key
      if (parsed?.refresh_token || parsed?.private_key) {
        // Store the whole ADC as JSON for use in OAuth flow
        await storeKey('gemini', JSON.stringify(parsed))
        return {
          platform: 'gemini',
          source: 'config_file',
          configPath: filePath,
          accountInfo: {
            email: parsed?.client_email,
          },
        }
      }
    } catch {
      // continue
    }
  }

  return { platform: 'gemini', source: 'not_found' }
}
