export const IPC = {
  // Scanner
  SCANNER_RUN: 'scanner:runScan',

  // Usage
  USAGE_FETCH_ALL: 'usage:fetchAll',
  USAGE_FETCH_ONE: 'usage:fetchOne',

  // Keys
  KEYS_ADD_MANUAL: 'keys:addManual',
  KEYS_REMOVE: 'keys:remove',

  // Auth
  AUTH_GOOGLE_OAUTH: 'auth:googleOAuth',

  // Accounts
  ACCOUNTS_GET_LINKED: 'accounts:getLinked',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',

  // App
  APP_GET_VERSION: 'app:getVersion',

  // Scraper
  SCRAPER_OPEN_LOGIN: 'scraper:openLogin',

  // Push channels (main → renderer via webContents.send)
  USAGE_REFRESHED: 'usage:refreshed',
  SCRAPER_LOGIN_COMPLETE: 'scraper:loginComplete',
} as const
