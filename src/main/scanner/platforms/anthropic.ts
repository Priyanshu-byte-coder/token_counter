import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import type { ScanResult } from '@shared/types'
import { ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

function isAnthropicKey(val: string): boolean {
  return val.startsWith('sk-ant-') && val.length > 20
}

export async function scanAnthropic(): Promise<ScanResult> {
  const home = homedir()
  const appdata = process.env.APPDATA ?? ''

  // 1. Claude Code OAuth credentials — ~/.claude/.credentials.json
  const credPaths = [
    join(home, '.claude', '.credentials.json'),
    join(home, '.claude', 'credentials.json'),
    ...(appdata ? [join(appdata, 'Claude', '.credentials.json')] : []),
  ]
  for (const filePath of credPaths) {
    if (!existsSync(filePath)) continue
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      const oauth = parsed?.claudeAiOauth
      const token = oauth?.accessToken ?? parsed?.accessToken

      if (typeof token === 'string' && isAnthropicKey(token)) {
        await storeKey('anthropic', token)
        // Store full OAuth metadata separately so usage fetcher can use it
        await storeKey('anthropic_meta', JSON.stringify({
          subscriptionType: oauth?.subscriptionType ?? 'unknown',
          rateLimitTier: oauth?.rateLimitTier ?? 'unknown',
          expiresAt: oauth?.expiresAt ?? null,
          scopes: oauth?.scopes ?? [],
          isOAuthToken: true,
        }))
        return {
          platform: 'anthropic',
          source: 'config_file',
          configPath: filePath,
          accountInfo: {
            email: oauth?.email,
          },
        }
      }
    } catch {
      // continue
    }
  }

  // 2. Env var API key (sk-ant-api03-... style)
  for (const envVar of ENV_VARS.anthropic) {
    const val = process.env[envVar]
    if (val && isAnthropicKey(val)) {
      await storeKey('anthropic', val)
      await storeKey('anthropic_meta', JSON.stringify({
        subscriptionType: 'api',
        isOAuthToken: false,
      }))
      return { platform: 'anthropic', source: 'env_var' }
    }
  }

  // 3. Config file API keys
  const configPaths = [
    join(home, '.claude', 'settings.json'),
    join(home, '.config', 'claude', 'config.json'),
    ...(appdata ? [join(appdata, 'Claude', 'settings.json')] : []),
  ]
  for (const filePath of configPaths) {
    if (!existsSync(filePath)) continue
    try {
      const parsed = JSON.parse(readFileSync(filePath, 'utf-8'))
      const key = parsed?.apiKey ?? parsed?.api_key ?? parsed?.ANTHROPIC_API_KEY
      if (typeof key === 'string' && isAnthropicKey(key)) {
        await storeKey('anthropic', key)
        await storeKey('anthropic_meta', JSON.stringify({ subscriptionType: 'api', isOAuthToken: false }))
        return { platform: 'anthropic', source: 'config_file', configPath: filePath }
      }
    } catch {
      // continue
    }
  }

  return { platform: 'anthropic', source: 'not_found' }
}
