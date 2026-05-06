import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchHuggingFaceUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'huggingface',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('huggingface')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  try {
    // Validate token and get account info — no token usage API exists
    const res = await axios.get('https://huggingface.co/api/whoami-v2', {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 8_000,
    })

    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      accountEmail: res.data?.email,
      error: 'HuggingFace does not expose token usage via API. Account verified.',
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
