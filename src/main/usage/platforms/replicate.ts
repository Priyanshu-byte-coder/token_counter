import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchReplicateUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'replicate',
    fetchedAt: new Date().toISOString(),
  }

  const token = await getKey('replicate')
  if (!token) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  try {
    // Replicate billing/account endpoint
    const res = await axios.get('https://api.replicate.com/v1/account', {
      headers: { Authorization: `Token ${token}` },
      timeout: 10_000,
    })

    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      accountEmail: res.data?.email,
      error: 'Replicate does not expose per-token usage via API. Account verified.',
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
