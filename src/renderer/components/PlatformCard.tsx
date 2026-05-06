import { useState } from 'react'
import { RefreshCw, ExternalLink, Trash2, LogIn } from 'lucide-react'
import type { PlatformState } from '../store/platformSlice'
import { PLATFORM_META } from '@shared/types'
import { PLATFORM_SCRAPE_CONFIGS } from '@shared/platform-configs'
import { usePlatformStore } from '../store/platformSlice'
import { ipc } from '../api/ipc'
import UsageBar from './UsageBar'
import DiscoveryBadge from './DiscoveryBadge'
import GoogleBadge from './GoogleBadge'

function formatCost(usd?: number) {
  if (usd === undefined) return null
  return `$${usd.toFixed(4)}`
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function PlatformCard({ state }: { state: PlatformState }) {
  const { scanResult, usageData, isLoadingUsage } = state
  const meta = PLATFORM_META[scanResult.platform]
  const scrapeConfig = PLATFORM_SCRAPE_CONFIGS[scanResult.platform]
  const { refreshOne, removePlatform } = usePlatformStore()

  const accountEmail = usageData?.accountEmail ?? scanResult.accountInfo?.email
  const notFound = scanResult.source === 'not_found'
  const needsLogin =
    usageData?.unavailableReason === 'needs_login' ||
    (notFound && !usageData && !isLoadingUsage)

  const loginUrl = usageData?.scraperLoginUrl ?? scrapeConfig?.loginUrl ?? meta.usagePage

  // Card border color: dim for not_found, normal for detected
  const borderColor = notFound ? 'border-slate-800/60' : 'border-slate-800'

  return (
    <div
      className={`bg-slate-900 border ${borderColor} rounded-xl p-4 hover:border-slate-700 transition-colors group ${notFound ? 'opacity-70 hover:opacity-100' : ''}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
            style={{
              backgroundColor: meta.color + (notFound ? '14' : '28'),
              border: `1px solid ${meta.color}${notFound ? '25' : '40'}`,
            }}
          >
            <span style={{ color: meta.color + (notFound ? 'aa' : '') }}>
              {meta.name.charAt(0)}
            </span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">{meta.name}</h3>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <DiscoveryBadge source={scanResult.source} />
              {accountEmail && <GoogleBadge email={accountEmail} isShared={false} />}
            </div>
          </div>
        </div>

        {/* Actions — only for non-not_found cards */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {!notFound && (
            <button
              onClick={() => refreshOne(scanResult.platform)}
              disabled={isLoadingUsage}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors disabled:opacity-40"
              title="Refresh"
            >
              <RefreshCw size={13} className={isLoadingUsage ? 'animate-spin' : ''} />
            </button>
          )}
          <button
            onClick={() => window.open(meta.website, '_blank')}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
            title="Open website"
          >
            <ExternalLink size={13} />
          </button>
          {!notFound && (
            <button
              onClick={() => removePlatform(scanResult.platform)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
              title="Remove"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Usage content */}
      {isLoadingUsage ? (
        <div className="h-8 flex items-center">
          <div className="h-1.5 bg-slate-800 rounded-full w-full overflow-hidden">
            <div
              className="h-full rounded-full animate-pulse"
              style={{ width: '60%', backgroundColor: meta.color, opacity: 0.3 }}
            />
          </div>
        </div>
      ) : usageData?.dataAvailable ? (
        <div className="space-y-2">
          <UsageBar
            used={usageData.tokensUsed}
            limit={usageData.tokensLimit}
            color={meta.color}
          />
          {usageData.costUsd !== undefined && (
            <p className="text-xs text-slate-500">
              Cost this month:{' '}
              <span className="text-slate-300">{formatCost(usageData.costUsd)}</span>
            </p>
          )}
        </div>
      ) : needsLogin ? (
        /* Primary CTA for all unconnected platforms */
        <ConnectAccountBtn
          platformId={scanResult.platform}
          loginUrl={loginUrl}
          label={`Connect ${meta.name}`}
          note={
            notFound
              ? 'Not detected on machine · connect via browser'
              : 'Log in once to enable live usage scraping'
          }
          color={meta.color}
        />
      ) : usageData?.unavailableReason === 'enterprise_only' ? (
        <p className="text-xs text-amber-500/80">Enterprise plan required for usage data.</p>
      ) : usageData?.unavailableReason === 'no_api' ? (
        <OpenDashboardBtn
          label="View usage dashboard"
          url={meta.usagePage}
          note={
            usageData.accountEmail
              ? `Connected · ${usageData.accountEmail}`
              : 'Connected but no parseable usage data'
          }
          color={meta.color}
        />
      ) : usageData?.error ? (
        <p className="text-xs text-red-400/70 line-clamp-2" title={usageData.error}>
          {usageData.error}
        </p>
      ) : (
        <ConnectAccountBtn
          platformId={scanResult.platform}
          loginUrl={loginUrl}
          label={`Connect ${meta.name}`}
          note="Connect via browser to see live usage"
          color={meta.color}
        />
      )}

      {/* Footer */}
      {usageData?.fetchedAt && !notFound && (
        <p className="text-[10px] text-slate-600 mt-2">
          Updated {timeAgo(usageData.fetchedAt)}
        </p>
      )}
    </div>
  )
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function ConnectAccountBtn({
  platformId,
  loginUrl,
  label,
  note,
  color,
}: {
  platformId: string
  loginUrl: string
  label: string
  note?: string
  color: string
}) {
  const { refreshOne } = usePlatformStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleConnect() {
    setLoading(true)
    setError('')
    try {
      // Success = navigated to main app area (away from login/auth/signin)
      const origin = new URL(loginUrl).origin
      const escapedOrigin = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const successPattern = `${escapedOrigin}(?!.*(login|auth|signin|sign-in|welcome))`
      const result = await ipc.scraper.openLogin(platformId, loginUrl, successPattern)
      if (result === 'success') {
        await refreshOne(platformId as import('@shared/types').PlatformId)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-1.5">
      {note && <p className="text-xs text-slate-500">{note}</p>}
      <button
        onClick={handleConnect}
        disabled={loading}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border disabled:opacity-50"
        style={{
          backgroundColor: color + '15',
          borderColor: color + '40',
          color,
        }}
      >
        <LogIn size={11} />
        {loading ? 'Opening browser…' : label}
      </button>
      {error && <p className="text-xs text-red-400/70">{error}</p>}
    </div>
  )
}

function OpenDashboardBtn({
  label,
  url,
  note,
  color,
}: {
  label: string
  url: string
  note?: string
  color: string
}) {
  return (
    <div className="space-y-1.5">
      {note && <p className="text-xs text-slate-500">{note}</p>}
      <button
        onClick={() => window.open(url, '_blank')}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border"
        style={{
          backgroundColor: color + '12',
          borderColor: color + '35',
          color,
        }}
      >
        <ExternalLink size={11} />
        {label}
      </button>
    </div>
  )
}
