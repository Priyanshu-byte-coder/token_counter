import { scrapeWithCapture } from '../index'

export interface OpenAIScrapedUsage {
  totalTokens?: number
  totalRequests?: number
  costUsd?: number
}

const CAPTURE_PATTERNS = [
  /platform\.openai\.com\/backend-api\/usage/,
  /api\.openai\.com\/v1\/usage/,
  /api\.openai\.com\/dashboard\/billing/,
  /platform\.openai\.com\/api\/usage/,
]

const LOGIN_PATTERNS = [
  /accounts\.openai\.com\/sign-in/,
  /auth0\.openai\.com/,
  /platform\.openai\.com\/auth/,
]

export async function scrapeOpenAIUsage(): Promise<{
  data: OpenAIScrapedUsage | null
  needsLogin: boolean
}> {
  const { responses, needsLogin } = await scrapeWithCapture(
    'https://platform.openai.com/usage',
    CAPTURE_PATTERNS,
    LOGIN_PATTERNS,
    8000,
  )

  if (needsLogin) return { data: null, needsLogin: true }
  if (responses.length === 0) return { data: null, needsLogin: false }

  let totalTokens = 0
  let totalRequests = 0
  let costUsd: number | undefined

  for (const { body } of responses) {
    if (!body || typeof body !== 'object') continue
    const d = body as Record<string, unknown>

    // OpenAI usage response: { data: [ { n_context_tokens_total, n_generated_tokens_total, ... } ] }
    const items = Array.isArray(d?.data) ? (d.data as Record<string, unknown>[]) : []
    for (const item of items) {
      totalTokens +=
        (typeof item?.n_context_tokens_total === 'number' ? item.n_context_tokens_total : 0) +
        (typeof item?.n_generated_tokens_total === 'number' ? item.n_generated_tokens_total : 0)
      totalRequests += typeof item?.n_requests === 'number' ? item.n_requests : 0
    }

    // Billing response: { total_usage: <cents> }
    if (typeof d?.total_usage === 'number') {
      costUsd = d.total_usage / 100
    }
  }

  if (totalTokens > 0 || costUsd !== undefined) {
    return {
      data: {
        totalTokens: totalTokens > 0 ? totalTokens : undefined,
        totalRequests: totalRequests > 0 ? totalRequests : undefined,
        costUsd,
      },
      needsLogin: false,
    }
  }

  return { data: responses.length > 0 ? {} : null, needsLogin: false }
}
