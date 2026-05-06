/**
 * Unified usage scraper — one function for all 12 platforms.
 * Loads the platform's usageUrl in a hidden BrowserWindow, captures internal
 * API responses via CDP, parses them with a per-platform parser.
 */
import { session as electronSession } from 'electron'
import type { UsageData, PlatformId } from '@shared/types'
import { PLATFORM_SCRAPE_CONFIGS } from '@shared/platform-configs'
import { scrapeWithCapture, SCRAPE_PARTITION } from './index'
import { PARSERS } from './parsers'

/**
 * Check whether the scrape session already has cookies for the given domain.
 * If true, the user has previously logged in and scraping may work automatically.
 */
export async function hasScraperSession(domain: string): Promise<boolean> {
  try {
    const ses = electronSession.fromPartition(SCRAPE_PARTITION)
    const cookies = await ses.cookies.get({ domain })
    // Look for meaningful auth cookies (session, token, auth — not just analytics)
    const authCookies = cookies.filter(
      (c) =>
        c.httpOnly === true ||
        /session|token|auth|csrf|sid/i.test(c.name)
    )
    return authCookies.length > 0
  } catch {
    return false
  }
}

/**
 * Login-detection patterns — if the page navigates to any of these,
 * the user is not logged in yet.
 */
const LOGIN_URL_PATTERNS = [
  /\/login/i,
  /\/signin/i,
  /\/sign-in/i,
  /\/auth\/login/i,
  /accounts\.google\.com/i,
  /auth0\./i,
  /okta\./i,
  /\/oauth\/authorize/i,
]

/**
 * Scrape usage data for any platform. Returns a full UsageData object.
 *
 * States:
 *  - dataAvailable: true   → got real numbers
 *  - needs_login           → not authenticated, show Connect button
 *  - no_api                → authenticated but page gave no parseable data
 *  - api_error             → scraper crashed
 */
export async function scrapeUsage(platformId: PlatformId): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: platformId,
    fetchedAt: new Date().toISOString(),
  }

  const config = PLATFORM_SCRAPE_CONFIGS[platformId]
  if (!config) {
    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      error: 'No scrape config for this platform.',
    }
  }

  const capturePatterns = config.capturePatterns.map((p) => new RegExp(p))
  const parser = PARSERS[platformId] ?? PARSERS['generic' as string]

  try {
    const { responses, needsLogin } = await scrapeWithCapture(
      config.usageUrl,
      capturePatterns,
      LOGIN_URL_PATTERNS,
      10000,  // 10s: enough for SPA to load + make API calls
    )

    if (needsLogin) {
      return {
        ...base,
        dataAvailable: false,
        unavailableReason: 'needs_login',
        scraperLoginUrl: config.loginUrl,
        error: `Connect your ${platformId} account to see live usage.`,
      }
    }

    const parsed = parser ? parser(responses) : null

    if (parsed && (parsed.tokensUsed !== undefined || parsed.costUsd !== undefined || parsed.tokensLimit !== undefined)) {
      return {
        ...base,
        dataAvailable: true,
        tokensUsed: parsed.tokensUsed,
        tokensLimit: parsed.tokensLimit,
        costUsd: parsed.costUsd,
        currency: parsed.currency,
        resetDate: parsed.resetDate,
        accountEmail: parsed.accountEmail ?? parsed.extra,
      }
    }

    // Logged in but couldn't parse numbers — page may have changed structure
    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'no_api',
      error:
        responses.length > 0
          ? `Page loaded (${responses.length} API calls captured) but usage format not recognized.`
          : `No API calls captured from ${config.usageUrl} — page may require interaction.`,
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
