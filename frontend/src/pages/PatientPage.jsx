import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getPrescriptionsByPatient } from '../api.js'

export default function PatientPage() {
  const { name } = useParams()
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getPrescriptionsByPatient(name)
      .then((res) => {
        setHistory(res.data || [])
      })
      .catch((err) => {
        toast.error("Could not load patient history.")
      })
      .finally(() => setLoading(false))
  }, [name])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-brand-400 border-t-transparent animate-spin-slow" />
        <p className="text-slate-400 text-sm">Loading patient timeline…</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto animate-slide-up">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate('/history')} className="btn-secondary py-1 px-3">← Back</button>
        <div>
          <h1 className="section-title mb-0">{name}'s Medical Profile</h1>
          <p className="section-subtitle mb-0">Timeline of prescriptions & insights</p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="text-slate-400">No records found for this patient.</p>
      ) : (
        <div className="space-y-8">
          {history.map((rx, idx) => {
            const dateStr = rx.date || new Date(rx.created_at).toLocaleDateString()
            const meds = Array.isArray(rx.medicines) ? rx.medicines : []
            const insights = rx.insights || {}

            return (
              <div key={rx.id} className="glass-card p-6 relative">
                <div className="absolute top-6 left-[-2rem] w-4 h-4 rounded-full bg-brand-500 ring-4 ring-surface" />
                {idx !== history.length - 1 && (
                  <div className="absolute top-10 left-[-1.5rem] w-0.5 h-[calc(100%+1rem)] bg-surface-border" />
                )}
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">{dateStr}</h3>
                    <p className="text-sm text-slate-400">Consulted {rx.doctor_name || 'Unknown Doctor'}</p>
                  </div>
                  <span className="badge-high text-xs">Record</span>
                </div>

                {insights.inferred_diagnosis && (
                  <div className="mb-4 bg-brand-950/30 border border-brand-800 rounded-lg p-3">
                    <p className="text-xs font-semibold text-brand-400 uppercase tracking-wider mb-1">Inferred Diagnosis</p>
                    <p className="text-sm text-white">{insights.inferred_diagnosis}</p>
                  </div>
                )}

                <div className="mb-4">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Prescribed Medicines ({meds.length})</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {meds.map((m, i) => (
                      <div key={i} className="bg-surface rounded-lg p-3 text-sm border border-surface-border">
                        <div className="font-medium text-white">{m.name || '—'}</div>
                        <div className="text-slate-400 text-xs mt-1">
                          {[m.dosage, m.frequency, m.duration].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {(insights.advice || insights.warnings) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-surface-border">
                    {insights.advice && (
                      <div>
                        <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">Advice / Insights</p>
                        <p className="text-sm text-slate-300">{insights.advice}</p>
                      </div>
                    )}
                    {insights.warnings && (
                      <div>
                        <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">Warnings</p>
                        <p className="text-sm text-slate-300">{insights.warnings}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
