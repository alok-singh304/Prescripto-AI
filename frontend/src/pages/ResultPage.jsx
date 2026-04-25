import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { savePrescription } from '../api.js'
import ChatAssistant from '../components/ChatAssistant.jsx'

const CONFIDENCE_CLASS = { high: 'badge-high', medium: 'badge-medium', low: 'badge-low' }

export default function ResultPage() {
  const { state } = useLocation()
  const navigate = useNavigate()

  // If navigated here directly without state, redirect home
  if (!state?.data) {
    navigate('/', { replace: true })
    return null
  }

  const [form, setForm]       = useState({ ...state.data })
  const [saving, setSaving]   = useState(false)
  const [showOcr, setShowOcr] = useState(false)

  // Generic field updater
  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  // Medicine field updater
  const setMedicineField = (idx, key) => (e) => {
    const meds = form.medicines.map((m, i) => i === idx ? { ...m, [key]: e.target.value } : m)
    setForm((f) => ({ ...f, medicines: meds }))
  }

  const addMedicine = () => setForm((f) => ({
    ...f,
    medicines: [...f.medicines, { name: '', dosage: '', frequency: '', duration: '' }],
  }))

  const removeMedicine = (idx) => setForm((f) => ({
    ...f,
    medicines: f.medicines.filter((_, i) => i !== idx),
  }))

  const handleSave = async () => {
    if (!form.patient_name.trim()) { toast.error('Patient name is required'); return }
    try {
      setSaving(true)
      await savePrescription({
        ...form,
        filename:    state.filename,
        raw_ocr_text: state.ocr_text,
        insights:     state.data.insights || null,
      })
      toast.success('Prescription saved successfully!')
      navigate('/history')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save prescription')
    } finally {
      setSaving(false)
    }
  }

  const auth = state.data.authenticity || { isValid: true, warnings: [] }

  return (
    <div className="max-w-3xl mx-auto animate-slide-up pb-24">
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="section-title mb-0">Extraction Result</h1>
          <p className="section-subtitle mb-0">Review and correct before saving</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">Confidence:</span>
          <span className={CONFIDENCE_CLASS[form.confidence] || 'badge-low'}>
            {form.confidence}
          </span>
        </div>
      </div>

      {/* ── Authenticity Banner ──────────────────────────────────────────────── */}
      {!auth.isValid || auth.warnings.length > 0 ? (
        <div className={`p-4 rounded-xl mb-6 border ${auth.isValid ? 'bg-amber-950/40 border-amber-800' : 'bg-rose-950/40 border-rose-800'}`}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">{auth.isValid ? '⚠️' : '🚨'}</span>
            <h3 className={`font-bold ${auth.isValid ? 'text-amber-500' : 'text-rose-500'}`}>
              {auth.isValid ? 'Prescription Contains Warnings' : 'Suspicious / Invalid Prescription'}
            </h3>
          </div>
          <ul className="list-disc list-inside text-sm text-slate-300 space-y-1 ml-1">
            {auth.warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      ) : (
        <div className="p-4 rounded-xl mb-6 border bg-emerald-950/20 border-emerald-800 flex items-center gap-2">
          <span className="text-emerald-500">✅</span>
          <span className="text-sm font-medium text-emerald-400">Valid Prescription Detected</span>
        </div>
      )}

      {/* ── Image thumbnail ──────────────────────────────────────────────────── */}
      {state.file_preview && (
        <div className="glass-card p-4 mb-6 flex items-center gap-4">
          <img src={state.file_preview} alt="Uploaded prescription" className="w-20 h-20 object-cover rounded-xl bg-white/5 shrink-0" />
          <div className="text-sm text-slate-400">
            <div className="text-slate-200 font-medium mb-1">Source Image</div>
            <div>{state.filename}</div>
          </div>
          <button
            onClick={() => setShowOcr(!showOcr)}
            className="ml-auto btn-secondary text-xs py-1.5 px-3"
          >
            {showOcr ? 'Hide' : 'Show'} OCR text
          </button>
        </div>
      )}

      {showOcr && (
        <div className="glass-card p-4 mb-6">
          <p className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Raw OCR Output</p>
          <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono bg-surface rounded-lg p-3 max-h-48 overflow-auto">
            {state.ocr_text || '(empty)'}
          </pre>
        </div>
      )}

      {/* ── Insights ─────────────────────────────────────────────────────────── */}
      {state.data.insights && (state.data.insights.inferred_diagnosis || state.data.insights.advice || state.data.insights.warnings) && (
        <div className="glass-card p-6 mb-5 bg-brand-950/20 border-brand-800">
          <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <span>✨</span> AI Medical Insights
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.data.insights.inferred_diagnosis && (
              <div className="md:col-span-2">
                <span className="text-xs font-semibold text-brand-400 uppercase tracking-wider mb-1 block">Inferred Diagnosis</span>
                <p className="text-sm text-slate-200">{state.data.insights.inferred_diagnosis}</p>
              </div>
            )}
            {state.data.insights.advice && (
              <div>
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1 block">General Advice</span>
                <p className="text-sm text-slate-300">{state.data.insights.advice}</p>
              </div>
            )}
            {state.data.insights.warnings && (
              <div>
                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1 block">Warnings / Interactions</span>
                <p className="text-sm text-slate-300">{state.data.insights.warnings}</p>
              </div>
            )}
          </div>

          {/* Diet & Lifestyle Section */}
          {(state.data.insights.diet?.length > 0 || state.data.insights.lifestyle?.length > 0 || state.data.insights.avoid?.length > 0) && (
            <div className="mt-6 pt-6 border-t border-brand-800/50 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {state.data.insights.diet?.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2 block flex items-center gap-1"><span className="text-base">🥗</span> Diet</span>
                  <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                    {state.data.insights.diet.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              )}
              {state.data.insights.lifestyle?.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-2 block flex items-center gap-1"><span className="text-base">🏃</span> Lifestyle</span>
                  <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                    {state.data.insights.lifestyle.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              )}
              {state.data.insights.avoid?.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-2 block flex items-center gap-1"><span className="text-base">🚫</span> Avoid</span>
                  <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                    {state.data.insights.avoid.map((item, i) => <li key={i}>{item}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Patient & Doctor ─────────────────────────────────────────────────── */}
      <div className="glass-card p-6 mb-5">
        <h2 className="text-base font-semibold text-white mb-4">Patient & Doctor</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs text-slate-400 mb-1 block">Patient Name *</span>
            <input id="patient-name" className="input-field" value={form.patient_name} onChange={setField('patient_name')} placeholder="Full name" />
          </label>
          <label className="block">
            <span className="text-xs text-slate-400 mb-1 block">Doctor Name</span>
            <input id="doctor-name" className="input-field" value={form.doctor_name} onChange={setField('doctor_name')} placeholder="Dr. ..." />
          </label>
          <label className="block">
            <span className="text-xs text-slate-400 mb-1 block">Date</span>
            <input id="rx-date" type="date" className="input-field" value={form.date} onChange={setField('date')} />
          </label>
          <label className="block">
            <span className="text-xs text-slate-400 mb-1 block">Confidence</span>
            <select id="confidence" className="input-field" value={form.confidence} onChange={setField('confidence')}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
        </div>
      </div>

      {/* ── Medicines ────────────────────────────────────────────────────────── */}
      <div className="glass-card p-6 mb-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Medicines ({form.medicines.length})</h2>
          <button onClick={addMedicine} className="btn-secondary text-xs py-1.5 px-3">+ Add</button>
        </div>

        {form.medicines.length === 0 && (
          <p className="text-sm text-slate-500 text-center py-4">No medicines extracted. Add them manually above.</p>
        )}

        <div className="flex flex-col gap-4">
          {form.medicines.map((med, idx) => (
            <div key={idx} className="bg-surface rounded-xl p-4 border border-surface-border">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-brand-400 uppercase tracking-wider">Medicine {idx + 1}</span>
                <button onClick={() => removeMedicine(idx)} className="text-xs text-slate-500 hover:text-rose-400 transition-colors">✕ Remove</button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'name',      label: 'Name',      placeholder: 'Amoxicillin' },
                  { key: 'dosage',    label: 'Dosage',    placeholder: '500mg' },
                  { key: 'frequency', label: 'Frequency', placeholder: 'Twice daily' },
                  { key: 'duration',  label: 'Duration',  placeholder: '7 days' },
                ].map(({ key, label, placeholder }) => (
                  <label key={key} className="block">
                    <span className="text-xs text-slate-500 mb-1 block">{label}</span>
                    <input
                      id={`med-${idx}-${key}`}
                      className="input-field"
                      value={med[key]}
                      onChange={setMedicineField(idx, key)}
                      placeholder={placeholder}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Notes ────────────────────────────────────────────────────────────── */}
      <div className="glass-card p-6 mb-6">
        <h2 className="text-base font-semibold text-white mb-4">Notes</h2>
        <textarea
          id="rx-notes"
          className="input-field resize-none"
          rows={3}
          value={form.notes}
          onChange={setField('notes')}
          placeholder="Additional instructions, allergies, follow-up…"
        />
      </div>

      {/* ── Actions ──────────────────────────────────────────────────────────── */}
      <div className="flex gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary flex-1 justify-center">
          ← Back
        </button>
        <button
          id="save-btn"
          onClick={handleSave}
          disabled={saving}
          className="btn-primary flex-1 justify-center py-3"
        >
          {saving ? (
            <><span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin-slow" /> Saving…</>
          ) : '💾 Save Prescription'}
        </button>
      </div>
      
      {/* ── Chat Assistant ───────────────────────────────────────────────────── */}
      <ChatAssistant prescriptionData={state.data} />
    </div>
  )
}
