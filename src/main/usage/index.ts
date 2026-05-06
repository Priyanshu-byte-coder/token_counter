import type { UsageData, PlatformId } from '@shared/types'
import { scrapeUsage, hasScraperSession } from '../scraper/unified'
import { PLATFORM_SCRAPE_CONFIGS } from '@shared/platform-configs'

const ALL_PLATFORMS = Object.keys(PLATFORM_SCRAPE_CONFIGS) as PlatformId[]

/**
 * A platform is "active" (worth fetching) when the user has explicitly connected it
 * via browser login (scraper session cookies exist for that domain).
 * API keys in keytar do NOT automatically trigger scraping — user must connect first.
 * Exception: cursor always shows (no login needed, no usage data either).
 */
async function isActivePlatform(id: PlatformId): Promise<boolean> {
  if (id === 'cursor') return true
  const config = PLATFORM_SCRAPE_CONFIGS[id]
  if (!config) return false
  return hasScraperSession(config.sessionDomain)
}

export async function fetchAllUsage(): Promise<UsageData[]> {
  const active = (
    await Promise.all(
      ALL_PLATFORMS.map(async (id) => ((await isActivePlatform(id)) ? id : null))
    )
  ).filter((id): id is PlatformId => id !== null)

  const results = await Promise.allSettled(active.map((id) => fetchOneUsage(id)))

  return results.map((r, i) => {
    if (r.status === 'fulfilled') return r.value
    return {
      platform: active[i],
      dataAvailable: false,
      unavailableReason: 'api_error' as const,
      fetchedAt: new Date().toISOString(),
      error: r.reason instanceof Error ? r.reason.message : String(r.reason),
    }
  })
}

export async function fetchOneUsage(platformId: PlatformId): Promise<UsageData> {
  return scrapeUsage(platformId)
}
