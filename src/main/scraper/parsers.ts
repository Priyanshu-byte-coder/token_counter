/**
 * Per-platform response parsers.
 * Each function receives all CDP-captured API responses from that platform's usage page
 * and tries to extract { tokensUsed, tokensLimit, costUsd, resetDate, accountEmail }.
 */
import type { CapturedResponse } from './index'

export interface ParsedUsage {
  tokensUsed?: number
  tokensLimit?: number
  costUsd?: number
  currency?: string
  resetDate?: string
  accountEmail?: string
  extra?: string   // human-readable extra info (e.g. "messages: 42/100")
}

type Parser = (responses: CapturedResponse[]) => ParsedUsage | null

// ─── Helpers ────────────────────────────────────────────────────────────────

function num(v: unknown): number | undefined {
  return typeof v === 'number' ? v : undefined
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined
}

function flatObjects(body: unknown): Record<string, unknown>[] {
  if (!body || typeof body !== 'object') return []
  const d = body as Record<string, unknown>
  const candidates: Record<string, unknown>[] = [d]
  for (const v of Object.values(d)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      candidates.push(v as Record<string, unknown>)
      candidates.push(...flatObjects(v))
    }
    if (Array.isArray(v)) {
      for (const item of v) {
        if (item && typeof item === 'object') {
          candidates.push(item as Record<string, unknown>)
          candidates.push(...flatObjects(item))
        }
      }
    }
  }
  return candidates
}

function findField(body: unknown, ...keys: string[]): unknown {
  for (const obj of flatObjects(body)) {
    for (const key of keys) {
      if (obj[key] !== undefined) return obj[key]
    }
  }
  return undefined
}

// ─── Parsers ────────────────────────────────────────────────────────────────

const anthropicParser: Parser = (responses) => {
  for (const { body } of responses) {
    // Look for message usage counts (Claude subscription = messages, not tokens)
    const messagesUsed = findField(body,
      'messages_used', 'messages_sent', 'monthly_messages_used', 'total_messages_used'
    )
    const messagesLimit = findField(body,
      'messages_limit', 'monthly_messages_limit', 'max_messages', 'message_limit'
    )
    const resetAt = findField(body, 'reset_at', 'monthly_reset_at', 'next_reset_at', 'resets_at')
    const plan = findField(body, 'subscription_type', 'plan', 'tier', 'plan_name')
    const email = findField(body, 'email', 'account_email', 'user_email')

    // Claude subscription tracks messages, map to tokensUsed for display consistency
    if (messagesUsed !== undefined || messagesLimit !== undefined) {
      const used = num(messagesUsed)
      const limit = num(messagesLimit)
      return {
        tokensUsed: used,
        tokensLimit: limit,
        resetDate: str(resetAt),
        accountEmail: str(email),
        extra: [
          used !== undefined ? `${used} messages used` : null,
          limit !== undefined ? `/ ${limit} limit` : null,
          plan ? `(${plan} plan)` : null,
        ].filter(Boolean).join(' '),
      }
    }
  }
  return null
}

const openaiParser: Parser = (responses) => {
  let totalTokens = 0
  let totalRequests = 0
  let costUsd: number | undefined

  for (const { body } of responses) {
    // Usage API: { data: [{ n_context_tokens_total, n_generated_tokens_total, n_requests }] }
    const items: Record<string, unknown>[] = Array.isArray(
      (body as Record<string, unknown>)?.data
    )
      ? ((body as Record<string, unknown>).data as Record<string, unknown>[])
      : []

    for (const item of items) {
      totalTokens +=
        (num(item.n_context_tokens_total) ?? 0) +
        (num(item.n_generated_tokens_total) ?? 0)
      totalRequests += num(item.n_requests) ?? 0
    }

    // Billing: { total_usage: <cents> }
    const totalUsageCents = (body as Record<string, unknown>)?.total_usage
    if (typeof totalUsageCents === 'number') {
      costUsd = totalUsageCents / 100
    }
  }

  if (totalTokens > 0 || costUsd !== undefined) {
    return {
      tokensUsed: totalTokens > 0 ? totalTokens : undefined,
      costUsd,
      currency: costUsd !== undefined ? 'USD' : undefined,
      extra: totalRequests > 0 ? `${totalRequests} requests` : undefined,
    }
  }
  return null
}

const groqParser: Parser = (responses) => {
  for (const { body } of responses) {
    const inputTokens = findField(body,
      'input_tokens', 'prompt_tokens', 'total_input_tokens'
    )
    const outputTokens = findField(body,
      'output_tokens', 'completion_tokens', 'total_output_tokens'
    )
    const totalTokens = findField(body,
      'total_tokens', 'tokens', 'total'
    )
    const requests = findField(body,
      'total_requests', 'request_count', 'num_requests', 'requests'
    )

    const inp = num(inputTokens)
    const out = num(outputTokens)
    const computed = (inp ?? 0) + (out ?? 0)
    const total = num(totalTokens) ?? (computed > 0 ? computed : undefined)

    if (total !== undefined || inp !== undefined) {
      return {
        tokensUsed: total,
        extra: [
          inp !== undefined ? `${inp.toLocaleString()} input` : null,
          out !== undefined ? `${out.toLocaleString()} output` : null,
          requests !== undefined ? `${num(requests)?.toLocaleString()} requests` : null,
        ].filter(Boolean).join(' · '),
      }
    }
  }
  return null
}

const genericParser: Parser = (responses) => {
  for (const { body } of responses) {
    const tokensUsed = findField(body,
      'tokens_used', 'total_tokens', 'token_count', 'usage_tokens',
      'input_tokens', 'prompt_tokens'
    )
    const tokensLimit = findField(body,
      'tokens_limit', 'token_limit', 'quota', 'monthly_limit'
    )
    const costUsd = findField(body, 'total_cost', 'cost', 'amount_due', 'total_amount')
    const resetDate = findField(body, 'reset_at', 'renewal_date', 'next_billing_date')

    if (tokensUsed !== undefined || tokensLimit !== undefined || costUsd !== undefined) {
      const cost = num(costUsd)
      return {
        tokensUsed: num(tokensUsed),
        tokensLimit: num(tokensLimit),
        costUsd: cost !== undefined && cost > 0 ? cost : undefined,
        resetDate: str(resetDate),
      }
    }
  }
  return null
}

// ─── Export ─────────────────────────────────────────────────────────────────

export const PARSERS: Record<string, Parser> = {
  anthropic: anthropicParser,
  openai: openaiParser,
  groq: groqParser,
  // All others use the generic parser which tries common field names
  gemini: genericParser,
  huggingface: genericParser,
  'github-copilot': genericParser,
  cursor: genericParser,
  mistral: genericParser,
  cohere: genericParser,
  together: genericParser,
  replicate: genericParser,
  perplexity: genericParser,
}
