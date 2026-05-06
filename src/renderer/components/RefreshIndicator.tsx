import { RefreshCw } from 'lucide-react'
import { usePlatformStore } from '../store/platformSlice'

export default function RefreshIndicator() {
  const { isScanning, lastScanned, refreshAll } = usePlatformStore()

  function timeAgo(iso: string | null) {
    if (!iso) return 'Never'
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60_000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    return `${Math.floor(mins / 60)}h ago`
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-500">
        Last updated: {timeAgo(lastScanned)}
      </span>
      <button
        onClick={refreshAll}
        disabled={isScanning}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-50 transition-colors"
      >
        <RefreshCw size={12} className={isScanning ? 'animate-spin' : ''} />
        Refresh
      </button>
    </div>
  )
}
