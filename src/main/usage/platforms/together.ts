import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchTogetherUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'together',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('together')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  // Try new domain first, fall back to old
  const baseUrls = [
    'https://api.together.ai',
    'https://api.together.xyz',
  ]

  for (const baseUrl of baseUrls) {
    try {
      const res = await axios.get(`${baseUrl}/v1/usage/tokens`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        timeout: 10_000,
      })

      const data = res.data
      return {
        ...base,
        dataAvailable: true,
        tokensUsed: data?.total_tokens ?? data?.tokens ?? 0,
        costUsd: data?.total_cost,
        currency: data?.currency ?? 'USD',
      }
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      if (status === 401 || status === 403) {
        return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: 'Invalid API key' }
      }
      if (status === 404) continue   // try next domain
      // Other error — skip to next
    }
  }

  // Neither domain returned usage data
  return {
    ...base,
    dataAvailable: false,
    unavailableReason: 'no_api',
    accountEmail: 'API key valid',
    error:
      'Together AI usage endpoint unavailable.\n' +
      'View usage at: https://api.together.ai/settings/billing',
  }
}
