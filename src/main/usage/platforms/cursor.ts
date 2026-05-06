import type { UsageData } from '@shared/types'

export async function fetchCursorUsage(): Promise<UsageData> {
  return {
    platform: 'cursor',
    fetchedAt: new Date().toISOString(),
    dataAvailable: false,
    unavailableReason: 'no_api',
    error: 'Cursor does not expose a public usage API. Check usage in Cursor Settings.',
  }
}
