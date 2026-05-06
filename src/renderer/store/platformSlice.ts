import { create } from 'zustand'
import type { ScanResult, UsageData, AppPrefs, GoogleAccountMap, PlatformId } from '@shared/types'
import { ipc } from '../api/ipc'

export interface PlatformState {
  scanResult: ScanResult
  usageData: UsageData | null
  isLoadingUsage: boolean
}

interface Store {
  platforms: PlatformState[]
  isScanning: boolean
  lastScanned: string | null
  googleAccounts: GoogleAccountMap
  hasGoogleConflict: boolean
  prefs: AppPrefs | null
  appVersion: string

  // Actions
  scan: () => Promise<void>
  refreshAll: () => Promise<void>
  refreshOne: (id: PlatformId) => Promise<void>
  addManual: (id: PlatformId, key: string) => Promise<void>
  removePlatform: (id: PlatformId) => Promise<void>
  loadPrefs: () => Promise<void>
  updatePrefs: (partial: Partial<AppPrefs>) => Promise<void>
  loadGoogleAccounts: () => Promise<void>
  connectGoogle: () => Promise<unknown>
  loadVersion: () => Promise<void>
}

export const usePlatformStore = create<Store>((set, get) => ({
  platforms: [],
  isScanning: false,
  lastScanned: null,
  googleAccounts: {},
  hasGoogleConflict: false,
  prefs: null,
  appVersion: '',

  scan: async () => {
    set({ isScanning: true })
    try {
      const scanResults = await ipc.scanner.runScan()
      const platforms: PlatformState[] = scanResults.map((sr) => ({
        scanResult: sr,
        usageData: null,
        isLoadingUsage: false,
      }))
      set({ platforms, isScanning: false, lastScanned: new Date().toISOString() })

      // Fire usage fetch in background — don't block the scan spinner on it.
      // Scraping opens hidden BrowserWindows and can take several seconds per platform.
      get().refreshAll().catch((err) =>
        console.error('[TokenScope] background refresh error:', err)
      )
    } catch (err) {
      set({ isScanning: false })
      throw err
    }
  },

  refreshAll: async () => {
    const usageList = await ipc.usage.fetchAll()
    set((state) => ({
      platforms: state.platforms.map((p) => {
        const usage = usageList.find((u) => u.platform === p.scanResult.platform)
        return usage ? { ...p, usageData: usage, isLoadingUsage: false } : p
      }),
    }))

    // Refresh account links after usage fetch
    await get().loadGoogleAccounts()
  },

  refreshOne: async (id: PlatformId) => {
    set((state) => ({
      platforms: state.platforms.map((p) =>
        p.scanResult.platform === id ? { ...p, isLoadingUsage: true } : p
      ),
    }))

    try {
      const usage = await ipc.usage.fetchOne(id)
      set((state) => ({
        platforms: state.platforms.map((p) =>
          p.scanResult.platform === id
            ? { ...p, usageData: usage, isLoadingUsage: false }
            : p
        ),
      }))
    } catch {
      set((state) => ({
        platforms: state.platforms.map((p) =>
          p.scanResult.platform === id ? { ...p, isLoadingUsage: false } : p
        ),
      }))
    }
  },

  addManual: async (id: PlatformId, key: string) => {
    await ipc.keys.addManual(id, key)
    // Add to platforms list if not already present
    set((state) => {
      const exists = state.platforms.some((p) => p.scanResult.platform === id)
      if (exists) return state
      return {
        platforms: [
          ...state.platforms,
          {
            scanResult: { platform: id, source: 'manual' },
            usageData: null,
            isLoadingUsage: false,
          },
        ],
      }
    })
    // Fetch usage for the newly added platform
    await get().refreshOne(id)
  },

  removePlatform: async (id: PlatformId) => {
    await ipc.keys.remove(id)
    set((state) => ({
      platforms: state.platforms.filter((p) => p.scanResult.platform !== id),
    }))
  },

  loadPrefs: async () => {
    const prefs = await ipc.settings.get()
    set({ prefs })
  },

  updatePrefs: async (partial: Partial<AppPrefs>) => {
    const updated = await ipc.settings.set(partial)
    set({ prefs: updated })
  },

  loadGoogleAccounts: async () => {
    const accounts = await ipc.accounts.getLinked()
    const hasConflict = Object.values(accounts).some((platforms) => platforms.length > 1)
    set({ googleAccounts: accounts, hasGoogleConflict: hasConflict })
  },

  connectGoogle: async () => {
    const result = await ipc.auth.googleOAuth()
    // If result has error field, return it for the UI to handle
    if (result && typeof result === 'object' && 'error' in (result as object)) {
      return result
    }
    await get().loadGoogleAccounts()
    // Re-fetch Gemini usage now that we have auth
    await get().refreshOne('gemini')
    return result
  },

  loadVersion: async () => {
    const v = await ipc.app.getVersion()
    set({ appVersion: v })
  },
}))
