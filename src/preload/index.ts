import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../main/ipc/channels'
import type { PlatformId, AppPrefs } from '../shared/types'

const electronAPI = {
  scanner: {
    runScan: () => ipcRenderer.invoke(IPC.SCANNER_RUN),
  },
  usage: {
    fetchAll: () => ipcRenderer.invoke(IPC.USAGE_FETCH_ALL),
    fetchOne: (platformId: PlatformId) => ipcRenderer.invoke(IPC.USAGE_FETCH_ONE, platformId),
  },
  keys: {
    addManual: (platformId: PlatformId, apiKey: string) =>
      ipcRenderer.invoke(IPC.KEYS_ADD_MANUAL, platformId, apiKey),
    remove: (platformId: PlatformId) => ipcRenderer.invoke(IPC.KEYS_REMOVE, platformId),
  },
  auth: {
    googleOAuth: () => ipcRenderer.invoke(IPC.AUTH_GOOGLE_OAUTH),
  },
  accounts: {
    getLinked: () => ipcRenderer.invoke(IPC.ACCOUNTS_GET_LINKED),
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC.SETTINGS_GET),
    set: (prefs: Partial<AppPrefs>) => ipcRenderer.invoke(IPC.SETTINGS_SET, prefs),
  },
  app: {
    getVersion: () => ipcRenderer.invoke(IPC.APP_GET_VERSION),
  },
  scraper: {
    openLogin: (platformId: string, loginUrl: string, successPattern: string) =>
      ipcRenderer.invoke(IPC.SCRAPER_OPEN_LOGIN, platformId, loginUrl, successPattern),
  },
  on: {
    usageRefreshed: (callback: () => void) => {
      ipcRenderer.on(IPC.USAGE_REFRESHED, () => callback())
      return () => ipcRenderer.removeAllListeners(IPC.USAGE_REFRESHED)
    },
    scraperLoginComplete: (callback: (platformId: string) => void) => {
      ipcRenderer.on(IPC.SCRAPER_LOGIN_COMPLETE, (_ev, platformId: string) => callback(platformId))
      return () => ipcRenderer.removeAllListeners(IPC.SCRAPER_LOGIN_COMPLETE)
    },
  },
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

export type ElectronAPI = typeof electronAPI
