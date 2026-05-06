import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchMistralUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'mistral',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('mistral')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  try {
    const res = await axios.get('https://api.mistral.ai/v1/usage', {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 10_000,
    })

    const data = res.data
    return {
      ...base,
      dataAvailable: true,
      tokensUsed: (data?.prompt_tokens ?? 0) + (data?.completion_tokens ?? 0),
    }
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status
    if (status === 401 || status === 403) {
      return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: 'Invalid API key' }
    }
    if (status === 404 || status === 405) {
      // Endpoint doesn't exist — API key is valid but no usage endpoint
      return {
        ...base,
        dataAvailable: false,
        unavailableReason: 'no_api',
        accountEmail: 'API key valid',
        error:
          'Mistral does not expose a public usage API.\n' +
          'View usage at: https://console.mistral.ai/billing/usage',
      }
    }
    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
