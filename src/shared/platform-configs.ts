/**
 * Central scraping configuration for every platform.
 * loginUrl   → where to open the browser for authentication
 * usageUrl   → the exact page to load for usage data
 * capturePatterns → regex strings matching the page's internal API calls (CDP intercept)
 * sessionDomain   → domain to check for existing session cookies
 */
export interface PlatformScrapeConfig {
  loginUrl: string
  usageUrl: string
  capturePatterns: string[]
  sessionDomain: string
}

export const PLATFORM_SCRAPE_CONFIGS: Record<string, PlatformScrapeConfig> = {
  anthropic: {
    loginUrl: 'https://claude.ai/login',
    usageUrl: 'https://claude.ai/settings/usage',
    capturePatterns: [
      'claude\\.ai/api/',
      'api\\.claude\\.ai/api/',
      'claude\\.ai/api/account',
      'claude\\.ai/api/usage',
      'claude\\.ai/api/organizations',
      'claude\\.ai/api/rate_limit',
      'claude\\.ai/api/entitlements',
    ],
    sessionDomain: 'claude.ai',
  },

  openai: {
    loginUrl: 'https://platform.openai.com/login',
    usageUrl: 'https://platform.openai.com/usage',
    capturePatterns: [
      'platform\\.openai\\.com/backend-api/usage',
      'platform\\.openai\\.com/backend-api/billing',
      'api\\.openai\\.com/v1/usage',
      'api\\.openai\\.com/dashboard/billing',
    ],
    sessionDomain: 'openai.com',
  },

  groq: {
    loginUrl: 'https://console.groq.com/login',
    usageUrl: 'https://console.groq.com/dashboard/usage?tab=activity',
    capturePatterns: [
      'console\\.groq\\.com/api/',
      'groq\\.com/api/usage',
      'groq\\.com/api/metrics',
      'groq\\.com/api/activity',
      'api\\.groq\\.com/',
    ],
    sessionDomain: 'groq.com',
  },

  gemini: {
    loginUrl: 'https://aistudio.google.com',
    usageUrl: 'https://aistudio.google.com',
    capturePatterns: [
      'generativelanguage\\.googleapis\\.com',
      'aistudio\\.google\\.com/api/',
    ],
    sessionDomain: 'google.com',
  },

  mistral: {
    loginUrl: 'https://console.mistral.ai',
    usageUrl: 'https://console.mistral.ai/billing/usage',
    capturePatterns: [
      'console\\.mistral\\.ai/api/',
      'api\\.mistral\\.ai/v1/usage',
    ],
    sessionDomain: 'mistral.ai',
  },

  cohere: {
    loginUrl: 'https://dashboard.cohere.com/welcome/login',
    usageUrl: 'https://dashboard.cohere.com/billing',
    capturePatterns: [
      'dashboard\\.cohere\\.com/api/',
      'api\\.cohere\\.com/v1/usage',
      'api\\.cohere\\.ai/v1/usage',
    ],
    sessionDomain: 'cohere.com',
  },

  together: {
    loginUrl: 'https://api.together.ai/signin',
    usageUrl: 'https://api.together.ai/settings/billing',
    capturePatterns: [
      'api\\.together\\.ai/api/',
      'api\\.together\\.ai/v1/usage',
      'api\\.together\\.xyz/v1/usage',
    ],
    sessionDomain: 'together.ai',
  },

  huggingface: {
    loginUrl: 'https://huggingface.co/login',
    usageUrl: 'https://huggingface.co/settings/billing',
    capturePatterns: [
      'huggingface\\.co/api/billing',
      'huggingface\\.co/api/users',
    ],
    sessionDomain: 'huggingface.co',
  },

  'github-copilot': {
    loginUrl: 'https://github.com/login',
    usageUrl: 'https://github.com/settings/billing/summary',
    capturePatterns: [
      'api\\.github\\.com/user',
      'github\\.com/api/v3/',
      'github\\.com/billing',
    ],
    sessionDomain: 'github.com',
  },

  cursor: {
    loginUrl: 'https://www.cursor.com/login',
    usageUrl: 'https://www.cursor.com/settings',
    capturePatterns: [
      'cursor\\.com/api/',
      'www2\\.cursor\\.sh/api/',
      'api2\\.cursor\\.sh/',
    ],
    sessionDomain: 'cursor.com',
  },

  replicate: {
    loginUrl: 'https://replicate.com/signin',
    usageUrl: 'https://replicate.com/account/billing',
    capturePatterns: [
      'replicate\\.com/api/',
      'api\\.replicate\\.com/v1/',
    ],
    sessionDomain: 'replicate.com',
  },

  perplexity: {
    loginUrl: 'https://www.perplexity.ai/login',
    usageUrl: 'https://www.perplexity.ai/settings/api',
    capturePatterns: [
      'perplexity\\.ai/api/',
      'www\\.perplexity\\.ai/api/',
    ],
    sessionDomain: 'perplexity.ai',
  },
}
