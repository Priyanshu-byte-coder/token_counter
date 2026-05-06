import type { GoogleAccountMap } from '@shared/types'
import { getKey } from '../keystore/index'

// Map: email -> platformIds[]
// Populated after OAuth flows complete
const emailToPlatforms: Map<string, string[]> = new Map()

export function registerAccountEmail(email: string, platformId: string): void {
  const existing = emailToPlatforms.get(email) ?? []
  if (!existing.includes(platformId)) {
    emailToPlatforms.set(email, [...existing, platformId])
  }
}

export function getLinkedAccounts(): GoogleAccountMap {
  const result: GoogleAccountMap = {}
  emailToPlatforms.forEach((platforms, email) => {
    result[email] = platforms
  })
  return result
}

export function hasConflict(): boolean {
  return Array.from(emailToPlatforms.values()).some((platforms) => platforms.length > 1)
}

/**
 * Re-builds the account map from stored keys + usage data.
 * Call this after a scan or OAuth flow.
 */
export async function refreshAccountLinks(
  usageDataList: Array<{ platform: string; accountEmail?: string }>
): Promise<void> {
  emailToPlatforms.clear()

  for (const usage of usageDataList) {
    if (usage.accountEmail) {
      registerAccountEmail(usage.accountEmail, usage.platform)
    }
  }

  // Also check if Google OAuth email is stored
  const geminiKey = await getKey('gemini_email')
  if (geminiKey) {
    registerAccountEmail(geminiKey, 'gemini')
  }
}
