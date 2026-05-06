import type { ScanResult } from '@shared/types'
import { ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanGroq(): Promise<ScanResult> {
  for (const envVar of ENV_VARS.groq) {
    const val = process.env[envVar]
    // Groq keys start with gsk_ but accept any reasonable key
    if (val && val.length > 20) {
      await storeKey('groq', val)
      return { platform: 'groq', source: 'env_var' }
    }
  }
  return { platform: 'groq', source: 'not_found' }
}
