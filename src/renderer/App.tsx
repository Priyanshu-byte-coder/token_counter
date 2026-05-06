import { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Overview from './pages/Overview'
import Platforms from './pages/Platforms'
import AddPlatform from './pages/AddPlatform'
import Settings from './pages/Settings'
import ErrorBoundary from './components/ErrorBoundary'
import { usePlatformStore } from './store/platformSlice'
import { ipc } from './api/ipc'

function AppContent() {
  const { scan, refreshAll, loadPrefs } = usePlatformStore()

  useEffect(() => {
    // Initial load — catch errors so they don't unmount the tree
    loadPrefs()
      .then(() => scan())
      .catch((err) => console.error('[TokenScope] startup error:', err))

    // Listen for push events from main process
    let cleanupRefresh: (() => void) | undefined
    let cleanupLogin: (() => void) | undefined
    try {
      cleanupRefresh = ipc.on.usageRefreshed(() => {
        refreshAll().catch((err) => console.error('[TokenScope] refresh error:', err))
      })
      cleanupLogin = ipc.on.scraperLoginComplete((platformId) => {
        const { refreshOne } = usePlatformStore.getState()
        refreshOne(platformId as import('@shared/types').PlatformId)
          .catch((err) => console.error('[TokenScope] post-login refresh error:', err))
      })
    } catch (err) {
      console.error('[TokenScope] failed to register listeners:', err)
    }

    return () => {
      cleanupRefresh?.()
      cleanupLogin?.()
    }
  }, [])

  return (
    <HashRouter>
      <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Navigate to="/overview" replace />} />
            <Route path="/overview" element={<Overview />} />
            <Route path="/platforms" element={<Platforms />} />
            <Route path="/add" element={<AddPlatform />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  )
}
