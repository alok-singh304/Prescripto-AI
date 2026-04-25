import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { listPrescriptions } from '../api.js'

const CONFIDENCE_CLASS = { high: 'badge-high', medium: 'badge-medium', low: 'badge-low' }

function formatDate(d) {
  if (!d) return '—'
  try { return new Date(d).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) }
  catch { return d }
}

export default function HistoryPage() {
  const navigate = useNavigate()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    listPrescriptions()
      .then((res) => setRecords(res.data || []))
      .catch((err) => {
        const msg = err?.response?.data?.message || err.message
        toast.error(`Could not load prescriptions: ${msg}`)
      })
      .finally(() => setLoading(false))
  }, [])

  const filtered = records.filter((r) =>
    !search ||
    r.patient_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.doctor_name?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-brand-400 border-t-transparent animate-spin-slow" />
        <p className="text-slate-400 text-sm">Loading prescriptions…</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto animate-slide-up">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="section-title mb-0">Prescription History</h1>
          <p className="section-subtitle mb-0">{records.length} record{records.length !== 1 ? 's' : ''} saved</p>
        </div>
        <button onClick={() => navigate('/')} className="btn-primary">+ New</button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <input
          id="history-search"
          className="input-field"
          placeholder="Search by patient or doctor name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 && (
        <div className="glass-card p-12 text-center">
          <div className="text-5xl mb-4">📋</div>
          <p className="text-slate-300 font-medium mb-1">No prescriptions found</p>
          <p className="text-slate-500 text-sm">
            {search ? 'Try a different search term.' : 'Upload your first prescription to get started.'}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {filtered.map((rx) => {
          const isOpen = expanded === rx.id
          const meds = Array.isArray(rx.medicines) ? rx.medicines : []
          return (
            <div key={rx.id} className="glass-card overflow-hidden">
              {/* Row */}
              <button
                id={`rx-row-${rx.id}`}
                onClick={() => setExpanded(isOpen ? null : rx.id)}
                className="w-full p-5 flex items-center gap-4 text-left hover:bg-surface-hover transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-950 border border-brand-800 flex items-center justify-center text-brand-400 font-bold text-lg shrink-0">
                  Rx
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-white">{rx.patient_name}</span>
                    <span className={CONFIDENCE_CLASS[rx.confidence] || 'badge-low'}>{rx.confidence}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {rx.doctor_name ? `Dr. ${rx.doctor_name}` : 'Doctor unknown'} • {formatDate(rx.date)}
                    {' '}• {meds.length} medicine{meds.length !== 1 ? 's' : ''}
                  </div>
                </div>
                <div className="text-xs text-slate-500 shrink-0">
                  {formatDate(rx.created_at)}
                  <span className="ml-2 text-slate-600">{isOpen ? '▲' : '▼'}</span>
                </div>
              </button>

              {/* Expanded details */}
              {isOpen && (
                <div className="border-t border-surface-border p-5 animate-fade-in">
                  {meds.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Medicines</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {meds.map((m, i) => (
                          <div key={i} className="bg-surface rounded-lg p-3 text-sm">
                            <div className="font-medium text-white">{m.name || '—'}</div>
                            <div className="text-slate-400 text-xs mt-1">
                              {[m.dosage, m.frequency, m.duration].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {rx.notes && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Notes</p>
                      <p className="text-sm text-slate-300">{rx.notes}</p>
                    </div>
                  )}
                  
                  <div className="mt-4 pt-4 border-t border-surface-border">
                    <button 
                      onClick={() => navigate(`/patient/${encodeURIComponent(rx.patient_name)}`)}
                      className="btn-primary py-1.5 px-4 text-xs"
                    >
                      View Full Patient Timeline
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
