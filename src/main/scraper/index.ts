/**
 * Browser-based scraper using Electron BrowserWindow + Chrome DevTools Protocol.
 * All scraped sessions share a persistent cookie partition so users only log in once.
 */
import { BrowserWindow, session as electronSession } from 'electron'

export const SCRAPE_PARTITION = 'persist:tokenscope-scrape'

export interface CapturedResponse {
  url: string
  body: unknown
}

export interface ScrapeResult {
  responses: CapturedResponse[]
  needsLogin: boolean
  finalUrl: string
}

/**
 * Load a URL in a hidden BrowserWindow, intercept matching API responses via CDP.
 * Returns captured responses and whether login was detected.
 */
export async function scrapeWithCapture(
  targetUrl: string,
  capturePatterns: RegExp[],
  loginPatterns: RegExp[],
  waitMs = 8000,
): Promise<ScrapeResult> {
  const win = new BrowserWindow({
    width: 1280,
    height: 900,
    show: false,
    webPreferences: {
      session: electronSession.fromPartition(SCRAPE_PARTITION),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  const responses: CapturedResponse[] = []
  // Map requestId → url for requests we care about
  const pending = new Map<string, string>()
  let needsLogin = false
  let finalUrl = targetUrl

  // Detect login redirects
  win.webContents.on('did-navigate', (_, url) => {
    finalUrl = url
    if (loginPatterns.some((p) => p.test(url))) {
      needsLogin = true
    }
  })
  win.webContents.on('will-redirect', (_, url) => {
    if (loginPatterns.some((p) => p.test(url))) {
      needsLogin = true
    }
  })

  const dbg = win.webContents.debugger

  try {
    dbg.attach('1.3')
  } catch {
    // Already attached
  }

  await dbg.sendCommand('Network.enable').catch(() => {})

  // Collect body-available promises so we can await them before returning
  const bodyPromises: Promise<void>[] = []

  dbg.on('message', (_ev, method, params) => {
    if (method === 'Network.requestWillBeSent') {
      const url: string = params.request?.url ?? ''
      if (capturePatterns.some((p) => p.test(url))) {
        pending.set(params.requestId, url)
      }
    }

    if (method === 'Network.loadingFinished') {
      const url = pending.get(params.requestId)
      if (!url) return
      pending.delete(params.requestId)

      const p = dbg
        .sendCommand('Network.getResponseBody', { requestId: params.requestId })
        .then(({ body, base64Encoded }: { body: string; base64Encoded: boolean }) => {
          const text = base64Encoded
            ? Buffer.from(body, 'base64').toString('utf-8')
            : body
          const parsed = JSON.parse(text)
          responses.push({ url, body: parsed })
        })
        .catch(() => {
          // Body unavailable or not JSON — skip
        })

      bodyPromises.push(p)
    }
  })

  try {
    await win.loadURL(targetUrl)
    // Wait for page to settle and fire its API calls
    await new Promise((r) => setTimeout(r, waitMs))
    // Drain any still-pending body reads
    await Promise.allSettled(bodyPromises)
  } catch {
    needsLogin = true
  }

  try { dbg.detach() } catch {}
  win.destroy()

  return { responses, needsLogin, finalUrl }
}

/** Map of open login windows per platform */
const loginWindows = new Map<string, BrowserWindow>()

/**
 * Open a visible browser window so the user can log into a platform.
 * Resolves 'success' when the page navigates away from login URLs,
 * or 'closed' if the user dismisses the window.
 */
export function openLoginWindow(
  platformId: string,
  loginUrl: string,
  successPattern: RegExp,
): Promise<'success' | 'closed'> {
  loginWindows.get(platformId)?.destroy()

  return new Promise((resolve) => {
    const win = new BrowserWindow({
      width: 1100,
      height: 750,
      title: `Connect — ${platformId}`,
      webPreferences: {
        session: electronSession.fromPartition(SCRAPE_PARTITION),
        nodeIntegration: false,
        contextIsolation: true,
      },
    })

    loginWindows.set(platformId, win)

    win.webContents.on('did-navigate', (_, url) => {
      if (successPattern.test(url)) {
        win.destroy()
        loginWindows.delete(platformId)
        resolve('success')
      }
    })

    win.on('closed', () => {
      loginWindows.delete(platformId)
      resolve('closed')
    })

    win.loadURL(loginUrl).catch(() => resolve('closed'))
    win.show()
  })
}
