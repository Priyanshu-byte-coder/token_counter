import type { ScanResult, UsageData, AppPrefs, GoogleAccountMap, PlatformId } from '@shared/types'

// Lazy accessor — never evaluated at module load time
function api() {
  if (!window.electronAPI) {
    throw new Error(
      'window.electronAPI is not defined. Preload script may have failed to load.'
    )
  }
  return window.electronAPI
}

export const ipc = {
  scanner: {
    runScan: (): Promise<ScanResult[]> => api().scanner.runScan(),
  },
  usage: {
    fetchAll: (): Promise<UsageData[]> => api().usage.fetchAll(),
    fetchOne: (id: PlatformId): Promise<UsageData> => api().usage.fetchOne(id),
  },
  keys: {
    addManual: (id: PlatformId, key: string): Promise<void> => api().keys.addManual(id, key),
    remove: (id: PlatformId): Promise<void> => api().keys.remove(id),
  },
  auth: {
    googleOAuth: (): Promise<{ email: string }> => api().auth.googleOAuth(),
  },
  accounts: {
    getLinked: (): Promise<GoogleAccountMap> => api().accounts.getLinked(),
  },
  settings: {
    get: (): Promise<AppPrefs> => api().settings.get(),
    set: (prefs: Partial<AppPrefs>): Promise<AppPrefs> => api().settings.set(prefs),
  },
  app: {
    getVersion: (): Promise<string> => api().app.getVersion(),
  },
  scraper: {
    openLogin: (platformId: string, loginUrl: string, successPattern: string) =>
      api().scraper.openLogin(platformId, loginUrl, successPattern),
  },
  on: {
    usageRefreshed: (cb: () => void) => api().on.usageRefreshed(cb),
    scraperLoginComplete: (cb: (platformId: string) => void) =>
      api().on.scraperLoginComplete(cb),
  },
}
