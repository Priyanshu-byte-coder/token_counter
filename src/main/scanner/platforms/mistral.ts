import type { ScanResult } from '@shared/types'
import { ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanMistral(): Promise<ScanResult> {
  for (const envVar of ENV_VARS.mistral) {
    const val = process.env[envVar]
    if (val && val.length > 20) {
      await storeKey('mistral', val)
      return { platform: 'mistral', source: 'env_var' }
    }
  }
  return { platform: 'mistral', source: 'not_found' }
}
