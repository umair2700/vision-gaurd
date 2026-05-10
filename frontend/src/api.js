const DEFAULT_API_BASE = 'https://vision-gaurd.onrender.com'
const rawBase = (import.meta.env.VITE_API_URL || '').trim()
const BASE = (rawBase || DEFAULT_API_BASE).replace(/\/+$/, '')
const TOKEN_KEY = 'vg_auth_token'

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

function authHeaders(extra = {}) {
  const token = getToken()
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra
}

async function readError(r) {
  const text = await r.text()
  try {
    const parsed = JSON.parse(text)
    return parsed.detail || parsed.message || text
  } catch {
    return text || `Request failed (${r.status})`
  }
}

export async function apiGet(path) {
  const r = await fetch(BASE + path, { headers: authHeaders() })
  if (!r.ok) throw new Error(await readError(r))
  return r.json()
}

export async function apiPost(path, body) {
  const r = await fetch(BASE + path, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(await readError(r))
  return r.json()
}

export async function apiDelete(path) {
  const r = await fetch(BASE + path, { method: 'DELETE', headers: authHeaders() })
  if (!r.ok) throw new Error(await readError(r))
  return r.json()
}

export async function uploadVideo(file) {
  const form = new FormData()
  form.append('file', file)
  const r = await fetch(BASE + '/api/upload', { method: 'POST', body: form, headers: authHeaders() })
  if (!r.ok) throw new Error(await readError(r))
  return r.json()
}

function toAbsoluteUrl(path) {
  if (!path) return path
  if (/^https?:\/\//i.test(path)) return path
  if (path.startsWith('/')) return `${BASE}${path}`
  return `${BASE}/${path}`
}

async function auth(path, payload) {
  const res = await apiPost(path, payload)
  if (res.token) setToken(res.token)
  return res
}

export const api = {
  getToken,
  clearToken,
  register:      (d) => auth('/api/auth/register', d),
  login:         (d) => auth('/api/auth/login', d),
  me:            () => apiGet('/api/auth/me'),
  logout:        async () => {
    try { await apiPost('/api/auth/logout', {}) }
    finally { clearToken() }
    return { success: true }
  },
  health:         () => apiGet('/api/health'),
  stats:          () => apiGet('/api/stats'),
  settings:       () => apiGet('/api/settings'),
  saveSettings:   (d) => apiPost('/api/settings', d),
  reloadModel:    () => apiGet('/api/reload-model'),
  upload:         uploadVideo,
  startDetection: (d) => apiPost('/api/detect', d),
  sessionStatus:  (id) => apiGet(`/api/sessions/${id}/status`),
  sessionDets:    (id) => apiGet(`/api/sessions/${id}/detections`),
  history:        () => apiGet('/api/history'),
  deleteSession:  (id) => apiDelete(`/api/history/${id}`),
  alerts:         () => apiGet('/api/alerts'),
  deleteAlert:    (id) => apiDelete(`/api/alerts/${id}`),
  absUrl:         toAbsoluteUrl,
}
