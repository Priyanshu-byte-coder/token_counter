export type PlatformId =
  | 'anthropic'
  | 'openai'
  | 'gemini'
  | 'huggingface'
  | 'github-copilot'
  | 'groq'
  | 'mistral'
  | 'cursor'
  | 'cohere'
  | 'together'
  | 'replicate'
  | 'perplexity'

export type DiscoverySource = 'config_file' | 'env_var' | 'manual' | 'not_found'

export interface ScanResult {
  platform: PlatformId
  source: DiscoverySource
  configPath?: string
  accountInfo?: {
    email?: string
    username?: string
    orgId?: string
  }
}

export type UnavailableReason = 'no_api' | 'enterprise_only' | 'api_error' | 'no_key' | 'needs_login'

export interface UsageData {
  platform: PlatformId
  dataAvailable: boolean
  unavailableReason?: UnavailableReason
  tokensUsed?: number
  tokensLimit?: number
  resetDate?: string       // ISO string
  costUsd?: number
  currency?: string
  fetchedAt: string        // ISO string
  error?: string
  accountEmail?: string
  /** Login URL for scraper-based platforms that need browser auth */
  scraperLoginUrl?: string
}

export interface AppPrefs {
  refreshIntervalMs: number
  scanOnStartup: boolean
  notifications: boolean
  manualPlatforms: ManualPlatformEntry[]
  lastScanTime: number
}

export interface ManualPlatformEntry {
  platformId: PlatformId
  label: string
  addedAt: string   // ISO string
}

export type GoogleAccountMap = Record<string, string[]>  // email -> platformIds[]

export interface PlatformMeta {
  id: PlatformId
  name: string
  color: string
  website: string
  usagePage: string        // direct link to usage/billing page
  hasUsageApi: boolean
  usageApiNote?: string
}

export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    color: '#d97706',
    website: 'https://console.anthropic.com',
    usagePage: 'https://console.anthropic.com/settings/billing',
    hasUsageApi: true,   // true for API keys; OAuth falls back gracefully
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    color: '#10a37f',
    website: 'https://platform.openai.com',
    usagePage: 'https://platform.openai.com/usage',
    hasUsageApi: true,
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    color: '#4285f4',
    website: 'https://aistudio.google.com',
    usagePage: 'https://console.cloud.google.com/billing',
    hasUsageApi: true,
    usageApiNote: 'Requires Google OAuth',
  },
  huggingface: {
    id: 'huggingface',
    name: 'HuggingFace',
    color: '#ff9d00',
    website: 'https://huggingface.co',
    usagePage: 'https://huggingface.co/settings/billing',
    hasUsageApi: false,
    usageApiNote: 'No usage API',
  },
  'github-copilot': {
    id: 'github-copilot',
    name: 'GitHub Copilot',
    color: '#8b949e',
    website: 'https://github.com/settings/copilot',
    usagePage: 'https://github.com/settings/billing',
    hasUsageApi: false,
    usageApiNote: 'Enterprise plan required',
  },
  cursor: {
    id: 'cursor',
    name: 'Cursor',
    color: '#7c3aed',
    website: 'https://cursor.sh',
    usagePage: 'https://www.cursor.com/settings',
    hasUsageApi: false,
    usageApiNote: 'No public API',
  },
  groq: {
    id: 'groq',
    name: 'Groq',
    color: '#f55036',
    website: 'https://console.groq.com',
    usagePage: 'https://console.groq.com/usage',
    hasUsageApi: false,
    usageApiNote: 'No public usage API',
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    color: '#ff6b6b',
    website: 'https://console.mistral.ai',
    usagePage: 'https://console.mistral.ai/billing/usage',
    hasUsageApi: true,   // has /v1/usage endpoint
  },
  cohere: {
    id: 'cohere',
    name: 'Cohere',
    color: '#39c5bb',
    website: 'https://dashboard.cohere.com',
    usagePage: 'https://dashboard.cohere.com/billing',
    hasUsageApi: true,   // has /v1/usage endpoint
  },
  together: {
    id: 'together',
    name: 'Together AI',
    color: '#a855f7',
    website: 'https://www.together.ai',
    usagePage: 'https://api.together.ai/settings/billing',
    hasUsageApi: true,
  },
  replicate: {
    id: 'replicate',
    name: 'Replicate',
    color: '#0ea5e9',
    website: 'https://replicate.com',
    usagePage: 'https://replicate.com/account/billing',
    hasUsageApi: false,
    usageApiNote: 'No usage API',
  },
  perplexity: {
    id: 'perplexity',
    name: 'Perplexity',
    color: '#20b2aa',
    website: 'https://www.perplexity.ai',
    usagePage: 'https://www.perplexity.ai/settings/api',
    hasUsageApi: false,
    usageApiNote: 'No public usage API',
  },
}
