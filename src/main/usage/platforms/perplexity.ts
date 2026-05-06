import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchPerplexityUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'perplexity',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('perplexity')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  try {
    // Perplexity does not have a documented public usage API
    // Attempt a known endpoint; degrade gracefully on 404/403
    await axios.get('https://api.perplexity.ai/usage', {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 8_000,
    })

    return { ...base, dataAvailable: false, unavailableReason: 'no_api' }
  } catch {
    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      error: 'Perplexity does not currently expose a public usage API.',
    }
  }
}
