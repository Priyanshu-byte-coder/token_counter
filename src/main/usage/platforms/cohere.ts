import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchCohereUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'cohere',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('cohere')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  try {
    // Cohere v1 usage endpoint
    const res = await axios.get('https://api.cohere.ai/v1/usage', {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 10_000,
    })

    const data = res.data
    const tokensUsed =
      data?.total_tokens ??
      data?.tokens_used ??
      (data?.total as { text?: number })?.text

    return {
      ...base,
      dataAvailable: true,
      tokensUsed: tokensUsed ?? 0,
      tokensLimit: data?.tokens_limit,
      resetDate: data?.monthly_reset_at,
    }
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status
    if (status === 401 || status === 403) {
      return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: 'Invalid API key' }
    }
    if (status === 404 || status === 405) {
      return {
        ...base,
        dataAvailable: false,
        unavailableReason: 'no_api',
        accountEmail: 'API key valid',
        error:
          'Cohere does not expose a public usage API.\n' +
          'View usage at: https://dashboard.cohere.com/billing',
      }
    }
    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
