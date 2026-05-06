import { usePlatformStore } from '../store/platformSlice'
import PlatformCard from '../components/PlatformCard'
import RefreshIndicator from '../components/RefreshIndicator'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { PLATFORM_META } from '@shared/types'

export default function Platforms() {
  const { platforms, isScanning, scan } = usePlatformStore()
  const [query, setQuery] = useState('')

  const filtered = platforms.filter((p) => {
    if (!query) return true
    const name = PLATFORM_META[p.scanResult.platform].name.toLowerCase()
    return name.includes(query.toLowerCase())
  })

  // Detected = found on this machine (config file, env var, or manually added)
  const detected = filtered.filter(
    (p) => p.scanResult.source !== 'not_found'
  )

  // Connectable = not on machine but user can connect via browser login
  const connectable = filtered.filter(
    (p) => p.scanResult.source === 'not_found'
  )

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Platforms</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {detected.length} detected · connect any platform via browser login
          </p>
        </div>
        <RefreshIndicator />
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="Filter platforms..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-300 placeholder-slate-600 focus:outline-none focus:border-slate-600 transition-colors"
        />
      </div>

      {isScanning ? (
        <div className="flex items-center gap-3 py-8 justify-center text-slate-500 text-sm">
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          Scanning machine for AI platforms...
        </div>
      ) : platforms.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <p className="text-slate-400 text-sm">No platforms found.</p>
          <button
            onClick={scan}
            className="text-sm px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
          >
            Scan Again
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Auto-discovered / manually added */}
          {detected.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
                Detected on this machine ({detected.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {detected.map((p) => (
                  <PlatformCard key={p.scanResult.platform} state={p} />
                ))}
              </div>
            </section>
          )}

          {/* Not detected but connectable via browser */}
          {connectable.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
                Connect via browser ({connectable.length})
              </h2>
              <p className="text-xs text-slate-600 mb-3">
                Not found on this machine — connect your account to see live usage.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {connectable.map((p) => (
                  <PlatformCard key={p.scanResult.platform} state={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
