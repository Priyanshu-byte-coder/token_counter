import { BrowserWindow } from 'electron'
import { createServer } from 'http'
import { URL } from 'url'
import axios from 'axios'
import { storeKey } from '../keystore/index'

const REDIRECT_PORT = 45301
const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/oauth/callback`

// Google OAuth client ID — users must set this to use Google/Gemini OAuth.
// Create one at https://console.cloud.google.com → APIs & Services → Credentials → OAuth 2.0 Client ID (Desktop app)
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? ''

export function isGoogleOAuthConfigured(): boolean {
  return GOOGLE_CLIENT_ID.length > 0
}

function generateCodeVerifier(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Buffer.from(array).toString('base64url')
}

async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(verifier)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Buffer.from(digest).toString('base64url')
}

export async function startGoogleOAuth(): Promise<{ email: string; accessToken: string }> {
  if (!isGoogleOAuthConfigured()) {
    throw new Error(
      'Google OAuth not configured. Create a Google Cloud project, enable the Google Identity API, ' +
      'create an OAuth 2.0 Client ID (Desktop app type), and set GOOGLE_CLIENT_ID as an environment variable before launching TokenScope.\n\n' +
      'Guide: https://console.cloud.google.com/apis/credentials'
    )
  }

  const codeVerifier = generateCodeVerifier()
  const codeChallenge = await generateCodeChallenge(codeVerifier)

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID)
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', 'openid email profile')
  authUrl.searchParams.set('code_challenge', codeChallenge)
  authUrl.searchParams.set('code_challenge_method', 'S256')
  authUrl.searchParams.set('access_type', 'offline')
  authUrl.searchParams.set('prompt', 'select_account')

  const code = await new Promise<string>((resolve, reject) => {
    const server = createServer((req, res) => {
      try {
        const url = new URL(req.url ?? '', REDIRECT_URI)
        const code = url.searchParams.get('code')
        const error = url.searchParams.get('error')

        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end(
          '<html><body style="font-family:sans-serif;text-align:center;padding:40px;background:#0f172a;color:#f1f5f9">' +
          '<h2>Auth complete.</h2><p>Return to TokenScope.</p></body></html>'
        )
        server.close()

        if (error) reject(new Error(`OAuth error: ${error}`))
        else if (code) resolve(code)
        else reject(new Error('No code in OAuth callback'))
      } catch (e) {
        reject(e)
      }
    })

    server.listen(REDIRECT_PORT, '127.0.0.1', () => {
      const win = new BrowserWindow({
        width: 500,
        height: 700,
        show: true,
        title: 'Sign in with Google',
        webPreferences: { nodeIntegration: false, contextIsolation: true },
      })
      win.loadURL(authUrl.toString())
      win.on('closed', () => {
        // User closed the window — reject if code not already resolved
        server.close()
        reject(new Error('OAuth window closed before completing sign-in'))
      })
    })

    server.on('error', reject)

    setTimeout(() => {
      server.close()
      reject(new Error('OAuth timed out after 5 minutes'))
    }, 300_000)
  })

  // Exchange code for tokens
  const tokenRes = await axios.post(
    'https://oauth2.googleapis.com/token',
    new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  )

  const { access_token, refresh_token } = tokenRes.data

  // Get user info
  const userRes = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  const email = userRes.data?.email as string

  // Store securely
  await storeKey('gemini', access_token)
  if (refresh_token) await storeKey('gemini_refresh', refresh_token)
  await storeKey('gemini_email', email)

  return { email, accessToken: access_token }
}
