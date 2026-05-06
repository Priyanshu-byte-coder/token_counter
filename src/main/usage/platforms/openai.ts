import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'
import { scrapeOpenAIUsage } from '../../scraper/platforms/openai'

interface OpenAIMeta {
  source: string          // 'codex_cli' | 'env_var' | 'config_file'
  subscriptionType: string
  isOAuthToken: boolean
  organizationId?: string | null
  model?: string | null
  provider?: string
}

async function getMeta(): Promise<OpenAIMeta | null> {
  const raw = await getKey('openai_meta')
  if (!raw) return null
  try { return JSON.parse(raw) } catch { return null }
}

export async function fetchOpenAIUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'openai',
    fetchedAt: new Date().toISOString(),
  }

  const apiKey = await getKey('openai')
  if (!apiKey) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  const meta = await getMeta()

  // Session tokens (sess-...) are ChatGPT web session cookies — no usage API access
  // Codex CLI with unknown key type — degrade gracefully
  const isSessionToken = apiKey.startsWith('sess-')
  if (isSessionToken || meta?.subscriptionType === 'unknown') {
    const source = meta?.source === 'codex_cli' ? 'Codex CLI' : 'ChatGPT'
    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      accountEmail: source,
      error:
        `${source} session detected.\n` +
        `Usage data requires an API key from platform.openai.com.\n` +
        `View usage at: https://platform.openai.com/usage`,
    }
  }

  // API key — call OpenAI usage endpoint
  try {
    const today = new Date()
    const dateStr = today.toISOString().split('T')[0]

    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
    }
    if (meta?.organizationId) {
      headers['OpenAI-Organization'] = meta.organizationId
    }

    const res = await axios.get('https://api.openai.com/v1/usage', {
      headers,
      params: { date: dateStr },
      timeout: 10_000,
    })

    const data = res.data
    // data.data is an array of hourly usage objects
    const totals = (data?.data ?? []).reduce(
      (acc: { tokens: number }, entry: Record<string, number>) => ({
        tokens:
          acc.tokens +
          (entry.n_context_tokens_total ?? 0) +
          (entry.n_generated_tokens_total ?? 0),
      }),
      { tokens: 0 }
    )

    // Also try billing endpoint for cost data
    let costUsd: number | undefined
    try {
      const startDate = new Date(today.getFullYear(), today.getMonth(), 1)
        .toISOString().split('T')[0]
      const billingRes = await axios.get(
        'https://api.openai.com/dashboard/billing/usage',
        {
          headers,
          params: { start_date: startDate, end_date: dateStr },
          timeout: 8_000,
        }
      )
      costUsd = billingRes.data?.total_usage != null
        ? billingRes.data.total_usage / 100  // returned in cents
        : undefined
    } catch {
      // billing endpoint optional — continue without cost
    }

    return {
      ...base,
      dataAvailable: true,
      tokensUsed: totals.tokens,
      ...(costUsd !== undefined ? { costUsd, currency: 'USD' } : {}),
      ...(meta?.source === 'codex_cli' ? { accountEmail: 'Codex CLI' } : {}),
    }
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status

    // 401/403 — invalid key
    if (status === 401 || status === 403) {
      return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: 'Invalid API key' }
    }

    // API error — fall back to scraping platform.openai.com/usage
    const { data: scraped, needsLogin } = await scrapeOpenAIUsage()

    if (needsLogin) {
      return {
        ...base,
        dataAvailable: false,
        unavailableReason: 'needs_login',
        accountEmail: meta?.source === 'codex_cli' ? 'Codex CLI' : undefined,
        scraperLoginUrl: 'https://platform.openai.com/login',
        error: 'Log in to platform.openai.com to enable usage scraping.',
      }
    }

    if (scraped?.totalTokens !== undefined || scraped?.costUsd !== undefined) {
      return {
        ...base,
        dataAvailable: true,
        tokensUsed: scraped.totalTokens,
        costUsd: scraped.costUsd,
        currency: scraped.costUsd !== undefined ? 'USD' : undefined,
        accountEmail: meta?.source === 'codex_cli' ? 'Codex CLI' : undefined,
      }
    }

    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
