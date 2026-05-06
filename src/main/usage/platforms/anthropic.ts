import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'
import { scrapeClaudeUsage } from '../../scraper/platforms/claude-ai'

interface AnthropicMeta {
  subscriptionType: string  // 'pro' | 'max' | 'free' | 'team' | 'api' | 'unknown'
  rateLimitTier?: string
  expiresAt?: number
  scopes?: string[]
  isOAuthToken: boolean
}

async function getMeta(): Promise<AnthropicMeta | null> {
  const raw = await getKey('anthropic_meta')
  if (!raw) return null
  try { return JSON.parse(raw) } catch { return null }
}

export async function fetchAnthropicUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'anthropic',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('anthropic')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  const meta = await getMeta()
  const isOAuth = meta?.isOAuthToken ?? apiKey.startsWith('sk-ant-oat')
  const planLabel = meta?.subscriptionType ?? 'pro'

  if (isOAuth) {
    // Claude Code OAuth token — scrape claude.ai/settings/usage
    const { data, needsLogin } = await scrapeClaudeUsage()

    if (needsLogin) {
      return {
        ...base,
        dataAvailable: false,
        unavailableReason: 'needs_login',
        accountEmail: `${planLabel} plan`,
        scraperLoginUrl: 'https://claude.ai/login',
        error: 'Log in to claude.ai to enable usage scraping.',
      }
    }

    if (data?.messagesUsed !== undefined) {
      return {
        ...base,
        dataAvailable: true,
        tokensUsed: data.messagesUsed,
        tokensLimit: data.messagesLimit,
        resetDate: data.resetAt,
        accountEmail: `${data.subscriptionType ?? planLabel} plan`,
      }
    }

    if (data?.tokensUsed !== undefined) {
      return {
        ...base,
        dataAvailable: true,
        tokensUsed: data.tokensUsed,
        tokensLimit: data.tokensLimit,
        accountEmail: `${planLabel} plan`,
      }
    }

    // Scrape succeeded but couldn't parse numbers — show subscription badge + link
    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      accountEmail: `${planLabel} plan`,
      error:
        `Claude Code (${planLabel} plan) — usage page loaded but data format changed.\n` +
        `View at: https://claude.ai/settings/usage`,
    }
  }

  // Regular API key — verify it works, then report no public usage API
  try {
    await axios.get('https://api.anthropic.com/v1/models', {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      timeout: 8_000,
    })
    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      accountEmail: 'API key valid',
      error:
        'Anthropic does not provide a public usage API for API keys.\n' +
        'View usage at: https://console.anthropic.com/settings/billing',
    }
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status
    if (status === 401 || status === 403) {
      return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: 'Invalid API key' }
    }
    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
