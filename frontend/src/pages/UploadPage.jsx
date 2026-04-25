import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { processImage } from '../api.js'

const MAX_MB = 10
const ACCEPT  = { 'image/jpeg': [], 'image/png': [], 'image/webp': [], 'image/bmp': [], 'image/tiff': [] }

export default function UploadPage() {
  const navigate = useNavigate()
  const [file, setFile]       = useState(null)
  const [preview, setPreview] = useState(null)
  const [stage, setStage]     = useState('idle') // idle | llm | done | error
  const [progress, setProgress] = useState('')

  const onDrop = useCallback((accepted, rejected) => {
    if (rejected.length > 0) {
      toast.error(`Invalid file: ${rejected[0].errors[0].message}`)
      return
    }
    const f = accepted[0]
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setStage('idle')
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPT,
    maxSize: MAX_MB * 1024 * 1024,
    maxFiles: 1,
  })

  const handleProcess = async () => {
    if (!file) { toast.error('Please upload a prescription image first.'); return }

    try {
      setStage('llm')
      setProgress('Sending image directly to Gemma for interpretation…')
      
      const resultPromise = processImage(file)
      
      const result = await resultPromise
      setStage('done')

      // Navigate to result page with data
      navigate('/result', {
        state: {
          data:        result.data,
          ocr_text:    result.ocr_text,
          filename:    result.filename,
          file_preview: preview,
        },
      })
    } catch (err) {
      setStage('error')
      const msg = err?.response?.data?.message || err.message || 'Processing failed'
      toast.error(msg, { duration: 6000 })
    }
  }

  const isProcessing = stage === 'llm'

  return (
    <div className="max-w-2xl mx-auto animate-slide-up">
      <h1 className="section-title">Upload Prescription</h1>
      <p className="section-subtitle">
        Upload a photo of any handwritten or printed prescription — our AI will extract and structure the data.
      </p>

      {/* ── Drop zone ───────────────────────────────────────────────────────── */}
      <div
        {...getRootProps()}
        className={`
          glass-card p-10 flex flex-col items-center justify-center text-center cursor-pointer
          border-2 border-dashed transition-all duration-300 mb-6
          ${isDragActive
            ? 'border-brand-400 bg-brand-950/40 scale-[1.01]'
            : 'border-surface-border hover:border-brand-600 hover:bg-surface-hover'}
        `}
      >
        <input {...getInputProps()} id="prescription-file-input" />
        <div className="text-5xl mb-4">{isDragActive ? '📂' : '🏥'}</div>
        <p className="text-white font-semibold text-lg mb-1">
          {isDragActive ? 'Drop it here…' : 'Drag & drop prescription'}
        </p>
        <p className="text-slate-400 text-sm">or click to browse • JPG, PNG, WEBP, BMP, TIFF • max {MAX_MB} MB</p>
      </div>

      {/* ── Preview ─────────────────────────────────────────────────────────── */}
      {preview && (
        <div className="glass-card p-4 mb-6 animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate-300">Preview</span>
            <button
              onClick={() => { setFile(null); setPreview(null); setStage('idle') }}
              className="text-xs text-slate-500 hover:text-rose-400 transition-colors"
            >
              ✕ Remove
            </button>
          </div>
          <img
            src={preview}
            alt="Prescription preview"
            className="w-full max-h-72 object-contain rounded-xl bg-white/5"
          />
          <p className="text-xs text-slate-500 mt-2 truncate">{file.name} • {(file.size / 1024).toFixed(0)} KB</p>
        </div>
      )}

      {/* ── Processing status ────────────────────────────────────────────────── */}
      {isProcessing && (
        <div className="glass-card p-4 mb-6 flex items-center gap-4 animate-pulse-glow">
          <div className="w-8 h-8 rounded-full border-2 border-brand-400 border-t-transparent animate-spin-slow shrink-0" />
          <div>
            <p className="text-brand-300 font-medium text-sm">{progress}</p>
            <p className="text-slate-500 text-xs">This may take 30–120 seconds for large models</p>
          </div>
        </div>
      )}

      {/* ── Action button ────────────────────────────────────────────────────── */}
      <button
        id="process-btn"
        onClick={handleProcess}
        disabled={!file || isProcessing}
        className="btn-primary w-full justify-center py-3 text-base"
      >
        {isProcessing ? (
          <>
            <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin-slow" />
            {stage === 'llm' ? 'Interpreting with Gemma Vision…' : 'Processing…'}
          </>
        ) : (
          <>✨ Extract Prescription Data</>
        )}
      </button>

      {/* ── Feature chips ────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2 mt-6 justify-center">
        {['Gemma Vision LLM', 'Structured JSON', 'MySQL Storage'].map((f) => (
          <span key={f} className="text-xs px-3 py-1 rounded-full bg-surface-card border border-surface-border text-slate-400">
            {f}
          </span>
        ))}
      </div>
    </div>
  )
}
