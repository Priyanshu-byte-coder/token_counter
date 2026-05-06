import { scrapeWithCapture } from '../index'

export interface GroqScrapedUsage {
  totalTokens?: number
  inputTokens?: number
  outputTokens?: number
  requestCount?: number
}

const CAPTURE_PATTERNS = [
  /console\.groq\.com\/api\//,
  /console\.groq\.com\/usage/,
  /api\.groq\.com\/v1\/usage/,
  /groq\.com\/api\/usage/,
  /groq\.com\/api\/metrics/,
]

const LOGIN_PATTERNS = [
  /console\.groq\.com\/login/,
  /console\.groq\.com\/auth/,
  /accounts\.groq\.com/,
  /groq\.com\/login/,
]

export async function scrapeGroqUsage(): Promise<{
  data: GroqScrapedUsage | null
  needsLogin: boolean
}> {
  const { responses, needsLogin } = await scrapeWithCapture(
    'https://console.groq.com/usage',
    CAPTURE_PATTERNS,
    LOGIN_PATTERNS,
    7000,
  )

  if (needsLogin) return { data: null, needsLogin: true }
  if (responses.length === 0) return { data: null, needsLogin: false }

  for (const { body } of responses) {
    const parsed = tryParseGroqResponse(body)
    if (parsed) return { data: parsed, needsLogin: false }
  }

  return { data: {}, needsLogin: false }
}

function tryParseGroqResponse(body: unknown): GroqScrapedUsage | null {
  if (!body || typeof body !== 'object') return null
  const d = body as Record<string, unknown>

  // Try common shapes
  const candidates = [
    d?.usage,
    d?.data,
    d?.metrics,
    Array.isArray(d?.data) ? (d.data as unknown[])[0] : undefined,
    d,
  ].filter(Boolean) as Record<string, unknown>[]

  for (const obj of candidates) {
    if (typeof obj !== 'object') continue
    const u = obj as Record<string, unknown>

    const inputTokens =
      typeof u?.input_tokens === 'number' ? u.input_tokens :
      typeof u?.prompt_tokens === 'number' ? u.prompt_tokens : undefined

    const outputTokens =
      typeof u?.output_tokens === 'number' ? u.output_tokens :
      typeof u?.completion_tokens === 'number' ? u.completion_tokens : undefined

    const totalTokens =
      typeof u?.total_tokens === 'number' ? u.total_tokens :
      typeof u?.tokens === 'number' ? u.tokens :
      (inputTokens !== undefined && outputTokens !== undefined
        ? inputTokens + outputTokens
        : undefined)

    if (totalTokens !== undefined || inputTokens !== undefined) {
      return {
        totalTokens,
        inputTokens,
        outputTokens,
        requestCount: typeof u?.total_requests === 'number' ? u.total_requests :
          typeof u?.request_count === 'number' ? u.request_count : undefined,
      }
    }
  }

  return null
}
