interface UsageBarProps {
  used?: number
  limit?: number
  color: string
  showNumbers?: boolean
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

export default function UsageBar({ used, limit, color, showNumbers = true }: UsageBarProps) {
  const pct = used !== undefined && limit ? Math.min((used / limit) * 100, 100) : null

  return (
    <div className="space-y-1.5">
      {showNumbers && (
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span>
            {used !== undefined ? formatTokens(used) : '—'} tokens used
          </span>
          {limit && <span className="text-slate-500">{formatTokens(limit)} limit</span>}
        </div>
      )}

      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        {pct !== null ? (
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              backgroundColor: color,
              opacity: pct > 85 ? 1 : 0.85,
            }}
          />
        ) : used !== undefined ? (
          // No limit known — show indeterminate fill
          <div
            className="h-full rounded-full w-1/3"
            style={{ backgroundColor: color, opacity: 0.5 }}
          />
        ) : null}
      </div>

      {pct !== null && pct > 85 && (
        <p className="text-xs text-amber-400">
          {Math.round(pct)}% used — approaching limit
        </p>
      )}
    </div>
  )
}
