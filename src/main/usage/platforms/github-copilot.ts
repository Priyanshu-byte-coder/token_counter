import axios from 'axios'
import type { UsageData } from '@shared/types'
import { getKey } from '../../keystore/index'

export async function fetchGitHubCopilotUsage(): Promise<UsageData> {
  const base: Pick<UsageData, 'platform' | 'fetchedAt'> = {
    platform: 'github-copilot',
    fetchedAt: new Date().toISOString(),
  }

  const token = await getKey('github-copilot')
  if (!token) return { ...base, dataAvailable: false, unavailableReason: 'no_key' }

  try {
    // Try enterprise usage endpoint first
    const res = await axios.get('https://api.github.com/enterprises/YOUR_ORG/copilot/usage', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
      timeout: 8_000,
    })

    if (res.data) {
      return {
        ...base,
        dataAvailable: true,
        tokensUsed: res.data?.total_suggestions_count,
      }
    }
  } catch {
    // Enterprise endpoint failed — likely not enterprise
  }

  // Verify token is valid via /user
  try {
    const userRes = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 8_000,
    })

    return {
      ...base,
      dataAvailable: false,
      unavailableReason: 'enterprise_only',
      accountEmail: userRes.data?.email ?? undefined,
      error: 'Copilot usage data requires GitHub Enterprise plan.',
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ...base, dataAvailable: false, unavailableReason: 'api_error', error: msg }
  }
}
