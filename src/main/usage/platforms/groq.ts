import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'
import { scrapeGroqUsage } from '../../scraper/platforms/groq'

export async function fetchGroqUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'groq',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('groq')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  // Validate key is live
  try {
    await axios.get('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 8_000,
    })
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status
    if (status === 401 || status === 403) {
      return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: 'Invalid API key' }
    }
    // Network error — continue anyway, scraper might still work
  }

  // Scrape console.groq.com/usage
  const { data, needsLogin } = await scrapeGroqUsage()

  if (needsLogin) {
    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'needs_login',
      accountEmail: 'Groq API key valid',
      scraperLoginUrl: 'https://console.groq.com/login',
      error: 'Log in to console.groq.com to enable usage scraping.',
    }
  }

  if (data?.totalTokens !== undefined || data?.inputTokens !== undefined) {
    const total = data.totalTokens ?? ((data.inputTokens ?? 0) + (data.outputTokens ?? 0))
    return {
      ...base,
      dataAvailable: true,
      tokensUsed: total,
      accountEmail: 'Groq API key valid',
    }
  }

  // Scrape returned no data — page loaded but no usage numbers found
  return {
    ...base,
    dataAvailable: false,
    unavailableReason: 'no_api',
    accountEmail: 'Groq API key valid',
    error:
      'Groq does not provide a public usage API.\n' +
      'View usage at: https://console.groq.com/usage',
  }
}
