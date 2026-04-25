import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import UploadPage from './pages/UploadPage.jsx'
import ResultPage from './pages/ResultPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import PatientPage from './pages/PatientPage.jsx'

const NAV = [
  { to: '/',        label: 'Upload',  icon: '⬆' },
  { to: '/history', label: 'History', icon: '📋' },
]

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155' },
          success: { iconTheme: { primary: '#0e8ee6', secondary: '#fff' } },
        }}
      />

      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <div className="flex min-h-screen">
        <aside className="hidden md:flex flex-col w-60 glass-card m-4 mr-0 rounded-r-none p-5 gap-3 shrink-0">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-lg font-black">Pc</div>
            <div>
              <div className="text-white font-bold text-sm leading-tight">Prescripto AI</div>
              <div className="text-slate-500 text-xs">Prescription Manager</div>
            </div>
          </div>

          <nav className="flex flex-col gap-1">
            {NAV.map(({ to, label, icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <span>{icon}</span> {label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto text-xs text-slate-600">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              gemma4:31b-cloud via Ollama
            </div>
            Supabase Backend
          </div>
        </aside>

        {/* ── Main ─────────────────────────────────────────────────────────── */}
        <main className="flex-1 flex flex-col min-h-screen">
          {/* Mobile header */}
          <header className="md:hidden flex items-center gap-3 p-4 border-b border-surface-border">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center font-black text-sm">Pc</div>
            <span className="font-bold text-white">Prescripto AI</span>
            <nav className="ml-auto flex gap-1">
              {NAV.map(({ to, label }) => (
                <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link text-xs${isActive ? ' active' : ''}`}>
                  {label}
                </NavLink>
              ))}
            </nav>
          </header>

          <div className="flex-1 p-6 md:p-8 animate-fade-in">
            <Routes>
              <Route path="/"        element={<UploadPage />} />
              <Route path="/result"  element={<ResultPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/patient/:name" element={<PatientPage />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  )
}
