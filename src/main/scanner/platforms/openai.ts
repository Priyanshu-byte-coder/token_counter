import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import type { ScanResult } from '@shared/types'
import { ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

function isOpenAIKey(val: string): boolean {
  // sk-, sk-proj-, sess- (session keys)
  return (val.startsWith('sk-') || val.startsWith('sess-')) && val.length > 20
}

export async function scanOpenAI(): Promise<ScanResult> {
  const home = homedir()
  const appdata = process.env.APPDATA ?? ''

  // 1. OpenAI Codex CLI — ~/.codex/auth.json
  const codexPaths = [
    join(home, '.codex', 'auth.json'),
    ...(appdata ? [join(appdata, 'Codex', 'auth.json')] : []),
  ]
  for (const filePath of codexPaths) {
    if (!existsSync(filePath)) continue
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      // Codex CLI stores { apiKey, provider, model } or { accessToken, ... }
      const key = parsed?.apiKey ?? parsed?.api_key ?? parsed?.accessToken ?? parsed?.token
      const provider = parsed?.provider ?? 'openai'

      if (typeof key === 'string' && isOpenAIKey(key)) {
        await storeKey('openai', key)
        await storeKey('openai_meta', JSON.stringify({
          source: 'codex_cli',
          provider,
          model: parsed?.model ?? null,
          isOAuthToken: false,
          subscriptionType: 'api',
        }))
        return {
          platform: 'openai',
          source: 'config_file',
          configPath: filePath,
          accountInfo: { email: parsed?.email },
        }
      }

      // Codex CLI found but key format unrecognised — still note presence
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        await storeKey('openai_meta', JSON.stringify({
          source: 'codex_cli',
          isOAuthToken: false,
          subscriptionType: 'unknown',
        }))
        return {
          platform: 'openai',
          source: 'config_file',
          configPath: filePath,
        }
      }
    } catch {
      // continue
    }
  }

  // 2. Env var API key
  for (const envVar of ENV_VARS.openai) {
    const val = process.env[envVar]
    if (val && isOpenAIKey(val)) {
      await storeKey('openai', val)
      await storeKey('openai_meta', JSON.stringify({
        source: 'env_var',
        isOAuthToken: false,
        subscriptionType: 'api',
      }))
      return { platform: 'openai', source: 'env_var' }
    }
  }

  // 3. OpenAI CLI / SDK config files
  const configPaths = [
    join(home, '.config', 'openai', 'config.json'),
    join(home, '.openai', 'config.json'),
    ...(appdata ? [join(appdata, 'OpenAI', 'config.json')] : []),
  ]
  for (const filePath of configPaths) {
    if (!existsSync(filePath)) continue
    try {
      const raw = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(raw)
      const key =
        parsed?.api_key ??
        parsed?.apiKey ??
        parsed?.OPENAI_API_KEY ??
        parsed?.openaiApiKey
      if (typeof key === 'string' && isOpenAIKey(key)) {
        await storeKey('openai', key)
        await storeKey('openai_meta', JSON.stringify({
          source: 'config_file',
          isOAuthToken: false,
          subscriptionType: 'api',
          organizationId: parsed?.organization ?? parsed?.org_id ?? null,
        }))
        return { platform: 'openai', source: 'config_file', configPath: filePath }
      }
    } catch {
      // continue
    }
  }

  return { platform: 'openai', source: 'not_found' }
}
