import type { ScanResult } from '@shared/types'
import { ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanTogether(): Promise<ScanResult> {
  for (const envVar of ENV_VARS.together) {
    const val = process.env[envVar]
    if (val && val.length > 20) {
      await storeKey('together', val)
      return { platform: 'together', source: 'env_var' }
    }
  }
  return { platform: 'together', source: 'not_found' }
}
