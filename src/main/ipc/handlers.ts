import { ipcMain, app, BrowserWindow } from 'electron'
import { IPC } from './channels'
import { runScan } from '../scanner/index'
import { fetchAllUsage, fetchOneUsage } from '../usage/index'
import { storeKey, deleteKey } from '../keystore/index'
import { getLinkedAccounts } from '../auth/account-linker'
import { getPrefs, setPrefs } from '../store/index'
import type { PlatformId, AppPrefs } from '@shared/types'

export function registerIpcHandlers(): void {
  // Scanner
  ipcMain.handle(IPC.SCANNER_RUN, async () => {
    return runScan()
  })

  // Usage
  ipcMain.handle(IPC.USAGE_FETCH_ALL, async () => {
    return fetchAllUsage()
  })

  ipcMain.handle(IPC.USAGE_FETCH_ONE, async (_event, platformId: PlatformId) => {
    return fetchOneUsage(platformId)
  })

  // Keys
  ipcMain.handle(IPC.KEYS_ADD_MANUAL, async (_event, platformId: PlatformId, apiKey: string) => {
    if (!platformId || !apiKey) throw new Error('platformId and apiKey required')
    await storeKey(platformId, apiKey)
  })

  ipcMain.handle(IPC.KEYS_REMOVE, async (_event, platformId: PlatformId) => {
    await deleteKey(platformId).catch(() => {})
    await deleteKey(`${platformId}_meta`).catch(() => {})
    // Also clear scraper session cookies for this platform
    try {
      const { PLATFORM_SCRAPE_CONFIGS } = await import('@shared/platform-configs')
      const { SCRAPE_PARTITION } = await import('../scraper/index')
      const { session: electronSession } = await import('electron')
      const config = PLATFORM_SCRAPE_CONFIGS[platformId]
      if (config) {
        const ses = electronSession.fromPartition(SCRAPE_PARTITION)
        await ses.clearStorageData({ storages: ['cookies'], origin: `https://${config.sessionDomain}` }).catch(() => {})
      }
    } catch {}
  })

  // Auth
  ipcMain.handle(IPC.AUTH_GOOGLE_OAUTH, async () => {
    const { startGoogleOAuth, isGoogleOAuthConfigured } = await import('../auth/google-oauth')
    if (!isGoogleOAuthConfigured()) {
      // Return structured error instead of throwing — renderer shows friendly message
      return {
        error: 'not_configured',
        message:
          'Google OAuth requires a Client ID. Create one at https://console.cloud.google.com/apis/credentials ' +
          '(OAuth 2.0 Client ID → Desktop app), then set GOOGLE_CLIENT_ID as an environment variable.',
      }
    }
    return startGoogleOAuth()
  })

  // Accounts
  ipcMain.handle(IPC.ACCOUNTS_GET_LINKED, async () => {
    return getLinkedAccounts()
  })

  // Settings
  ipcMain.handle(IPC.SETTINGS_GET, () => {
    return getPrefs()
  })

  ipcMain.handle(IPC.SETTINGS_SET, (_event, partial: Partial<AppPrefs>) => {
    return setPrefs(partial)
  })

  // Scraper login
  ipcMain.handle(IPC.SCRAPER_OPEN_LOGIN, async (_event, platformId: string, loginUrl: string, successPattern: string) => {
    const { openLoginWindow } = await import('../scraper/index')
    const result = await openLoginWindow(platformId, loginUrl, new RegExp(successPattern))

    if (result === 'success') {
      // Push event so renderer refreshes this platform
      const win = BrowserWindow.getAllWindows()[0]
      win?.webContents.send(IPC.SCRAPER_LOGIN_COMPLETE, platformId)
    }

    return result
  })

  // App
  ipcMain.handle(IPC.APP_GET_VERSION, () => {
    return app.getVersion()
  })
}
