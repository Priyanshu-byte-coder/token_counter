import type { DiscoverySource } from '@shared/types'

const CONFIG: Record<DiscoverySource, { label: string; classes: string }> = {
  config_file: {
    label: 'Auto-discovered',
    classes: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25',
  },
  env_var: {
    label: 'Env var',
    classes: 'bg-blue-500/15 text-blue-400 border border-blue-500/25',
  },
  manual: {
    label: 'Manual',
    classes: 'bg-violet-500/15 text-violet-400 border border-violet-500/25',
  },
  not_found: {
    label: 'Not found',
    classes: 'bg-slate-700/50 text-slate-500 border border-slate-700',
  },
}

export default function DiscoveryBadge({ source }: { source: DiscoverySource }) {
  const { label, classes } = CONFIG[source] ?? CONFIG.not_found
  return (
    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${classes}`}>
      {label}
    </span>
  )
}
