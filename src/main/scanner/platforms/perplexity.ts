import type { ScanResult } from '@shared/types'
import { ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanPerplexity(): Promise<ScanResult> {
  for (const envVar of ENV_VARS.perplexity) {
    const val = process.env[envVar]
    if (val && val.length > 10) {
      await storeKey('perplexity', val)
      return { platform: 'perplexity', source: 'env_var' }
    }
  }
  return { platform: 'perplexity', source: 'not_found' }
}
