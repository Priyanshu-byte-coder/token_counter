import { scrapeWithCapture } from '../index'

export interface ClaudeScrapedUsage {
  messagesUsed?: number
  messagesLimit?: number
  tokensUsed?: number
  tokensLimit?: number
  resetAt?: string
  subscriptionType?: string
}

const CAPTURE_PATTERNS = [
  /claude\.ai\/api\/account/,
  /claude\.ai\/api\/organizations/,
  /claude\.ai\/api\/usage/,
  /claude\.ai\/api\/rate_limit/,
  /claude\.ai\/api\/entitlements/,
  /api\.claude\.ai\/api\//,
]

const LOGIN_PATTERNS = [/claude\.ai\/login/, /claude\.ai\/auth/]

export async function scrapeClaudeUsage(): Promise<{
  data: ClaudeScrapedUsage | null
  needsLogin: boolean
}> {
  const { responses, needsLogin } = await scrapeWithCapture(
    'https://claude.ai/settings/usage',
    CAPTURE_PATTERNS,
    LOGIN_PATTERNS,
    7000,
  )

  if (needsLogin) return { data: null, needsLogin: true }
  if (responses.length === 0) return { data: null, needsLogin: false }

  for (const { body } of responses) {
    const parsed = tryParseClaudeResponse(body)
    if (parsed) return { data: parsed, needsLogin: false }
  }

  // Responses captured but couldn't extract numbers — return empty object (logged in, no data parsed)
  return { data: {}, needsLogin: false }
}

function tryParseClaudeResponse(body: unknown): ClaudeScrapedUsage | null {
  if (!body || typeof body !== 'object') return null
  const d = body as Record<string, unknown>

  // Shape 1: { account: { usage: { messages_used, messages_limit, reset_at } } }
  // Shape 2: { usage: { messages_used, ... } }
  // Shape 3: { messages_used, messages_limit, ... }
  // Shape 4: { data: { ... } }

  const candidates = [
    (d?.account as Record<string, unknown>)?.usage,
    d?.usage,
    d?.account,
    d?.data,
    d,
  ].filter(Boolean) as Record<string, unknown>[]

  for (const obj of candidates) {
    const messagesUsed =
      obj?.messages_used ??
      obj?.messages_sent ??
      obj?.monthly_messages_used ??
      obj?.total_messages_used

    const messagesLimit =
      obj?.messages_limit ??
      obj?.monthly_messages_limit ??
      obj?.max_messages

    const tokensUsed =
      obj?.tokens_used ??
      obj?.input_tokens_used ??
      obj?.context_tokens_used

    const resetAt =
      obj?.reset_at ??
      obj?.monthly_reset_at ??
      obj?.next_reset_at

    const subscriptionType =
      obj?.subscription_type ??
      obj?.plan ??
      obj?.tier ??
      (d?.account as Record<string, unknown>)?.subscription_type

    if (messagesUsed !== undefined || tokensUsed !== undefined || messagesLimit !== undefined) {
      return {
        messagesUsed: typeof messagesUsed === 'number' ? messagesUsed : undefined,
        messagesLimit: typeof messagesLimit === 'number' ? messagesLimit : undefined,
        tokensUsed: typeof tokensUsed === 'number' ? tokensUsed : undefined,
        resetAt: typeof resetAt === 'string' ? resetAt : undefined,
        subscriptionType: typeof subscriptionType === 'string' ? subscriptionType : undefined,
      }
    }
  }

  return null
}
