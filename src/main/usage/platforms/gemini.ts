import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchGeminiUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'gemini',
    fetchedAt: new Date().toISOString(),
  }

  const storedKey = await getKey('gemini')
  if (!storedKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  // Gemini usage requires Cloud Billing API + OAuth — complex setup.
  // Basic API key doesn't expose usage data.
  // If user has gone through Google OAuth flow, we'd have email at minimum.
  // For now: show account detected, no token counts available without Cloud project setup.
  return {
    ...base,
    dataAvailable: false,
    unavailableReason: 'no_api',
    error: 'Usage data requires Google Cloud project + Billing API. Connect via Google OAuth for account info.',
  }
}
