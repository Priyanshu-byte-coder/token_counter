import { useEffect } from 'react'
import { Zap, TrendingUp, AlertCircle } from 'lucide-react'
import { usePlatformStore } from '../store/platformSlice'
import { PLATFORM_META } from '@shared/types'
import GoogleConflictBanner from '../components/GoogleConflictBanner'
import RefreshIndicator from '../components/RefreshIndicator'

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
}: {
  label: string
  value: string
  sub?: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  color: string
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: color + '20' }}
        >
          <Icon size={14} style={{ color }} />
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-100 font-mono">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  )
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

export default function Overview() {
  const { platforms, isScanning, scan, googleAccounts, hasGoogleConflict, loadVersion, appVersion } =
    usePlatformStore()

  useEffect(() => {
    loadVersion().catch(() => {})
  }, [])

  const withData = platforms.filter((p) => p.usageData?.dataAvailable)
  const totalTokens = withData.reduce((sum, p) => sum + (p.usageData?.tokensUsed ?? 0), 0)
  const totalCost = withData.reduce((sum, p) => sum + (p.usageData?.costUsd ?? 0), 0)
  const errorCount = platforms.filter(
    (p) => p.usageData && !p.usageData.dataAvailable &&
      p.usageData.unavailableReason === 'api_error'
  ).length
  // Detected platforms with no usage API (subscription accounts, no-API platforms)
  const noApiDetected = platforms.filter(
    (p) =>
      p.usageData?.unavailableReason === 'no_api' ||
      (p.usageData?.unavailableReason === 'no_key' && p.scanResult.source !== 'not_found')
  )

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">All AI platforms at a glance</p>
        </div>
        <div className="flex items-center gap-3">
          {appVersion && (
            <span className="text-xs text-slate-600 font-mono">v{appVersion}</span>
          )}
          <RefreshIndicator />
        </div>
      </div>

      {/* Google conflict warning */}
      {hasGoogleConflict && <GoogleConflictBanner accounts={googleAccounts} />}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="Total Tokens"
          value={formatTokens(totalTokens)}
          sub={`across ${withData.length} platforms`}
          icon={Zap}
          color="#3b82f6"
        />
        <StatCard
          label="Est. Cost"
          value={`$${totalCost.toFixed(4)}`}
          sub="this month"
          icon={TrendingUp}
          color="#10b981"
        />
        <StatCard
          label="Platforms"
          value={String(platforms.length)}
          sub={errorCount > 0 ? `${errorCount} with errors` : 'all connected'}
          icon={AlertCircle}
          color={errorCount > 0 ? '#f59e0b' : '#8b5cf6'}
        />
      </div>

      {/* Per-platform mini bars */}
      {platforms.length === 0 ? (
        <div className="text-center py-16 text-slate-600">
          {isScanning ? (
            <div className="space-y-2">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm">Scanning for AI platforms...</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-slate-400">No platforms found.</p>
              <button
                onClick={scan}
                className="text-sm px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
              >
                Scan Now
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Platforms with token data */}
          {withData.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-medium text-slate-400">Platform breakdown</h2>
              <div className="space-y-1">
                {withData
                  .filter((p) => p.usageData?.tokensUsed !== undefined)
                  .sort((a, b) => (b.usageData?.tokensUsed ?? 0) - (a.usageData?.tokensUsed ?? 0))
                  .map((p) => {
                    const meta = PLATFORM_META[p.scanResult.platform]
                    const used = p.usageData?.tokensUsed ?? 0
                    const pct = totalTokens > 0 ? (used / totalTokens) * 100 : 0
                    return (
                      <div key={p.scanResult.platform} className="flex items-center gap-3 py-1.5">
                        <span className="text-xs text-slate-400 w-36 truncate">{meta.name}</span>
                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, backgroundColor: meta.color }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 font-mono w-16 text-right">
                          {formatTokens(used)}
                        </span>
                      </div>
                    )
                  })}
              </div>
            </div>
          )}

          {/* Detected platforms with no usage API */}
          {noApiDetected.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-medium text-slate-400">Detected — no usage API</h2>
              <div className="flex flex-wrap gap-2">
                {noApiDetected.map((p) => {
                  const meta = PLATFORM_META[p.scanResult.platform]
                  const label = p.usageData?.accountEmail
                  return (
                    <div
                      key={p.scanResult.platform}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border"
                      style={{
                        backgroundColor: meta.color + '10',
                        borderColor: meta.color + '30',
                        color: meta.color,
                      }}
                    >
                      <span
                        className="w-3 h-3 rounded-sm flex-shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{meta.name}</span>
                      {label && <span className="opacity-60">· {label}</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
