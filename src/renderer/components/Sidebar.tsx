import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Layers, PlusCircle, Settings, Zap } from 'lucide-react'
import { usePlatformStore } from '../store/platformSlice'

const NAV = [
  { to: '/overview', icon: LayoutDashboard, label: 'Overview' },
  { to: '/platforms', icon: Layers, label: 'Platforms' },
  { to: '/add', icon: PlusCircle, label: 'Add Platform' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar() {
  const { platforms, isScanning } = usePlatformStore()

  return (
    <aside className="w-56 h-screen bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
            <Zap size={14} className="text-white" />
          </div>
          <span className="font-semibold text-slate-100 text-sm tracking-wide">TokenScope</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              isScanning ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
            }`}
          />
          {isScanning ? 'Scanning...' : `${platforms.length} platforms`}
        </div>
      </div>
    </aside>
  )
}
