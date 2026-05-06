import { useEffect, useState } from 'react'
import { usePlatformStore } from '../store/platformSlice'

const INTERVAL_OPTIONS = [
  { label: '1 minute', value: 60_000 },
  { label: '5 minutes', value: 300_000 },
  { label: '15 minutes', value: 900_000 },
  { label: '30 minutes', value: 1_800_000 },
  { label: '1 hour', value: 3_600_000 },
]

export default function Settings() {
  const { prefs, loadPrefs, updatePrefs, scan } = usePlatformStore()
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    loadPrefs()
  }, [])

  async function handleIntervalChange(ms: number) {
    await updatePrefs({ refreshIntervalMs: ms })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function handleToggle(key: 'scanOnStartup' | 'notifications', value: boolean) {
    await updatePrefs({ [key]: value })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (!prefs) {
    return (
      <div className="p-6">
        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-lg space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">Configure TokenScope behavior</p>
      </div>

      <div className="space-y-4">
        {/* Refresh interval */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <div>
            <h3 className="text-sm font-medium text-slate-200">Auto-refresh interval</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              How often to automatically fetch token usage from all platforms
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {INTERVAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleIntervalChange(opt.value)}
                className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                  prefs.refreshIntervalMs === opt.value
                    ? 'bg-blue-600/20 border-blue-500/50 text-blue-400'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800">
          <ToggleRow
            label="Scan on startup"
            description="Automatically scan for new platforms when app opens"
            value={prefs.scanOnStartup}
            onChange={(v) => handleToggle('scanOnStartup', v)}
          />
          <ToggleRow
            label="Notifications"
            description="Show system notifications when usage limits approach"
            value={prefs.notifications}
            onChange={(v) => handleToggle('notifications', v)}
          />
        </div>

        {/* Manual scan */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-medium text-slate-200 mb-1">Manual scan</h3>
          <p className="text-xs text-slate-500 mb-3">
            Re-scan all config files and environment variables for AI platform keys
          </p>
          <button
            onClick={scan}
            className="px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg transition-colors"
          >
            Run Scan Now
          </button>
        </div>
      </div>

      {saved && (
        <p className="text-xs text-emerald-400 animate-pulse">Settings saved.</p>
      )}

      {/* Footer info */}
      <div className="pt-4 border-t border-slate-800 space-y-1">
        <p className="text-xs text-slate-600">
          All API keys stored in OS keychain (Windows Credential Manager / macOS Keychain / libsecret).
        </p>
        <p className="text-xs text-slate-600">
          Keys never leave your machine and are never sent to any server.
        </p>
      </div>
    </div>
  )
}

function ToggleRow({
  label,
  description,
  value,
  onChange,
}: {
  label: string
  description: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div>
        <p className="text-sm text-slate-200">{label}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-9 h-5 rounded-full transition-colors ${
          value ? 'bg-blue-600' : 'bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
            value ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}
