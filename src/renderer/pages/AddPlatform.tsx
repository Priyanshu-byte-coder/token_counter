import { useState } from 'react'
import { CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { usePlatformStore } from '../store/platformSlice'
import { PLATFORM_META } from '@shared/types'
import type { PlatformId } from '@shared/types'

const PLATFORM_OPTIONS = Object.values(PLATFORM_META)
  .filter((m) => m.id !== 'cursor')  // cursor has no key
  .sort((a, b) => a.name.localeCompare(b.name))

export default function AddPlatform() {
  const { addManual, platforms } = usePlatformStore()
  const [selectedId, setSelectedId] = useState<PlatformId>('anthropic')
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const alreadyAdded = platforms.some((p) => p.scanResult.platform === selectedId)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!apiKey.trim()) return

    setStatus('loading')
    setErrorMsg('')

    try {
      await addManual(selectedId, apiKey.trim())
      setStatus('success')
      setApiKey('')
      setTimeout(() => setStatus('idle'), 3000)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add platform')
    }
  }

  const selected = PLATFORM_META[selectedId]

  return (
    <div className="p-6 max-w-lg">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-100">Add Platform</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manually connect an AI platform with your API key
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Platform selector */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
            Platform
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value as PlatformId)}
            className="w-full px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-slate-600 transition-colors appearance-none"
          >
            {PLATFORM_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Platform info */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg border text-xs"
          style={{
            backgroundColor: selected.color + '10',
            borderColor: selected.color + '30',
            color: selected.color,
          }}
        >
          <div
            className="w-4 h-4 rounded font-bold flex items-center justify-center text-white"
            style={{ backgroundColor: selected.color }}
          >
            {selected.name.charAt(0)}
          </div>
          <span>
            {selected.hasUsageApi
              ? 'Usage data available via API'
              : selected.usageApiNote ?? 'Usage data not available via API'}
          </span>
          {alreadyAdded && (
            <span className="ml-auto text-amber-400">Already connected</span>
          )}
        </div>

        {/* API Key input */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
            API Key
          </label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your API key..."
              className="w-full px-3 py-2.5 pr-10 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-slate-600 font-mono transition-colors"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
            >
              {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-1.5">
            Key stored in OS keychain. Never leaves your machine.
          </p>
        </div>

        {/* Status */}
        {status === 'success' && (
          <div className="flex items-center gap-2 text-emerald-400 text-sm">
            <CheckCircle size={14} />
            Platform added and usage fetched successfully.
          </div>
        )}
        {status === 'error' && (
          <div className="flex items-center gap-2 text-red-400 text-sm">
            <AlertCircle size={14} />
            {errorMsg}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={!apiKey.trim() || status === 'loading'}
          className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
        >
          {status === 'loading' ? 'Connecting...' : 'Connect Platform'}
        </button>
      </form>

      {/* Google OAuth shortcut */}
      <div className="mt-6 pt-6 border-t border-slate-800">
        <p className="text-xs text-slate-500 mb-3">Or connect with OAuth</p>
        <GoogleOAuthButton />
      </div>
    </div>
  )
}

const GOOGLE_ICON = (
  <svg width="14" height="14" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
)

function GoogleOAuthButton() {
  const { connectGoogle } = usePlatformStore()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [notConfigured, setNotConfigured] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleClick() {
    setLoading(true)
    setNotConfigured(false)
    setErrorMsg('')
    try {
      const result = await connectGoogle()
      // Main process returns { error: 'not_configured', message } instead of throwing
      if (result && typeof result === 'object' && 'error' in result) {
        if ((result as { error: string }).error === 'not_configured') {
          setNotConfigured(true)
        } else {
          setErrorMsg((result as { message: string }).message ?? 'Unknown error')
        }
      } else {
        setDone(true)
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'OAuth failed')
    } finally {
      setLoading(false)
    }
  }

  if (notConfigured) {
    return (
      <div className="space-y-2 text-xs">
        <p className="text-amber-400 font-medium">Google OAuth not configured</p>
        <ol className="text-slate-400 space-y-1 list-decimal list-inside">
          <li>Go to <span className="text-blue-400">console.cloud.google.com</span></li>
          <li>Create project → APIs &amp; Services → Credentials</li>
          <li>Create OAuth 2.0 Client ID (Desktop app type)</li>
          <li>Set <code className="bg-slate-800 px-1 py-0.5 rounded text-slate-300">GOOGLE_CLIENT_ID</code> env var</li>
          <li>Restart TokenScope</li>
        </ol>
        <button
          onClick={() => setNotConfigured(false)}
          className="text-slate-500 hover:text-slate-300 mt-1"
        >
          ← Back
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <button
        onClick={handleClick}
        disabled={loading || done}
        className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg text-sm text-slate-300 transition-colors disabled:opacity-50"
      >
        {GOOGLE_ICON}
        {done ? 'Google connected' : loading ? 'Connecting...' : 'Connect Google (Gemini)'}
      </button>
      {errorMsg && (
        <p className="text-red-400 text-xs">{errorMsg}</p>
      )}
    </div>
  )
}
