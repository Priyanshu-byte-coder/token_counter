import { useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import type { GoogleAccountMap } from '@shared/types'

export default function GoogleConflictBanner({ accounts }: { accounts: GoogleAccountMap }) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  const conflicting = Object.entries(accounts).filter(([, platforms]) => platforms.length > 1)
  if (conflicting.length === 0) return null

  return (
    <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-3 mb-4">
      <AlertTriangle size={16} className="text-amber-400 mt-0.5 shrink-0" />
      <div className="flex-1 text-sm">
        <p className="text-amber-300 font-medium mb-1">Multiple platforms share a Google account</p>
        <ul className="text-amber-400/80 text-xs space-y-0.5">
          {conflicting.map(([email, platforms]) => (
            <li key={email}>
              <span className="text-amber-300">{email}</span> — used by{' '}
              {platforms.join(', ')}
            </li>
          ))}
        </ul>
        <p className="text-amber-400/60 text-xs mt-1">
          Usage may be aggregated across these platforms.
        </p>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="text-amber-500/60 hover:text-amber-400 transition-colors shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  )
}
