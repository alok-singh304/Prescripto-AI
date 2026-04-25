import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 300_000, // 5 min for large LLM inference
})

// ── Upload image (multipart) ─────────────────────────────────────────────────
export async function uploadImage(file, onProgress) {
  const form = new FormData()
  form.append('image', file)
  const { data } = await api.post('/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded / e.total) * 100)),
  })
  return data
}

// ── Process uploaded image (OCR + LLM) ──────────────────────────────────────
export async function processImage(file) {
  const form = new FormData()
  form.append('image', file)
  const { data } = await api.post('/process', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

// ── Save prescription ────────────────────────────────────────────────────────
export async function savePrescription(payload) {
  const { data } = await api.post('/prescriptions/save', payload)
  return data
}

// ── List all prescriptions ───────────────────────────────────────────────────
export async function listPrescriptions() {
  const { data } = await api.get('/prescriptions')
  return data
}

// ── Get single prescription ──────────────────────────────────────────────────
export async function getPrescription(id) {
  const { data } = await api.get(`/prescriptions/${id}`)
  return data
}

// ── Update prescription ──────────────────────────────────────────────────────
export async function updatePrescription(id, payload) {
  const { data } = await api.patch(`/prescriptions/${id}`, payload)
  return data
}

// ── Get patient history ──────────────────────────────────────────────────────
export async function getPrescriptionsByPatient(name) {
  const { data } = await api.get(`/prescriptions/patient/${encodeURIComponent(name)}`)
  return data
}

// ── Chat Assistant ───────────────────────────────────────────────────────────
export async function sendChatQuery(prescriptionData, userQuery) {
  const { data } = await api.post('/chat', { prescriptionData, userQuery })
  return data
}
