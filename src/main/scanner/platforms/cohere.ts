import type { ScanResult } from '@shared/types'
import { ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanCohere(): Promise<ScanResult> {
  for (const envVar of ENV_VARS.cohere) {
    const val = process.env[envVar]
    if (val && val.length > 20) {
      await storeKey('cohere', val)
      return { platform: 'cohere', source: 'env_var' }
    }
  }
  return { platform: 'cohere', source: 'not_found' }
}
