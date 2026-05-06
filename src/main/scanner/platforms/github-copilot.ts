import { existsSync, readFileSync } from 'fs'
import type { ScanResult } from '@shared/types'
import { CONFIG_PATHS, ENV_VARS } from '../paths'
import { storeKey } from '../../keystore/index'

export async function scanGitHubCopilot(): Promise<ScanResult> {
  // 1. Check env vars
  for (const envVar of ENV_VARS['github-copilot']) {
    const val = process.env[envVar]
    if (val && (val.startsWith('ghp_') || val.startsWith('gho_') || val.startsWith('github_pat_'))) {
      await storeKey('github-copilot', val)
      return { platform: 'github-copilot', source: 'env_var' }
    }
  }

  // 2. Check GitHub Copilot hosts.json (written by VS Code Copilot extension)
  for (const filePath of CONFIG_PATHS['github-copilot']) {
    if (!existsSync(filePath)) continue
    try {
      const raw = readFileSync(filePath, 'utf-8')
      // hosts.json structure: { "github.com": { "oauth_token": "...", "user": "..." } }
      const parsed = JSON.parse(raw)
      const githubEntry = parsed?.['github.com']
      if (githubEntry) {
        const token = githubEntry?.oauth_token ?? githubEntry?.token
        const user = githubEntry?.user
        if (token) {
          await storeKey('github-copilot', token)
          return {
            platform: 'github-copilot',
            source: 'config_file',
            configPath: filePath,
            accountInfo: { username: user },
          }
        }
      }
    } catch {
      // continue
    }
  }

  return { platform: 'github-copilot', source: 'not_found' }
}
