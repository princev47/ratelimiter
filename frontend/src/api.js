import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/',
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function login(email, password) {
  const res = await api.post('/auth/login', { email, password })
  return res.data
}

export async function fetchAuditLogs(params) {
  const res = await api.get('/admin/audit-logs', { params })
  return res.data
}

export async function fetchRateLimitConfigs() {
  const res = await api.get('/admin/rate-limits')
  return res.data
}

export async function saveRateLimitConfig(payload) {
  const res = await api.post('/admin/rate-limits', payload)
  return res.data
}

export async function register(email, password, name) {
  const res = await api.post('/auth/register', { email, password, name })
  return res.data
}

export async function fetchApiKeys() {
  const res = await api.get('/auth/apikeys')
  return res.data
}

export async function createApiKey(payload) {
  const res = await api.post('/auth/apikeys', payload)
  return res.data
}

export async function fetchProfile() {
  const res = await api.get('/auth/me')
  return res.data
}

export async function deleteRateLimitConfig(id) {
  const res = await api.delete(`/admin/rate-limits/${id}`)
  return res.data
}

export async function deleteApiKey(id) {
  const res = await api.delete(`/auth/apikeys/${id}`)
  return res.data
}

export async function fetchAnalyticsOverview() {
  const res = await api.get('/admin/analytics/overview')
  return res.data
}

export async function fetchTopApis(limit = 10) {
  const res = await api.get('/admin/analytics/top-apis', { params: { limit } })
  return res.data
}

export async function fetchTrafficTrends(interval = 'day', days = 7) {
  const res = await api.get('/admin/analytics/trends', { params: { interval, days } })
  return res.data
}

export async function fetchUsageStats(limit = 10) {
  const res = await api.get('/admin/analytics/usage', { params: { limit } })
  return res.data
}

export async function fetchAllUsers() {
  const res = await api.get('/admin/users')
  return res.data
}

export async function updateUserAdminStatus(userId, isAdmin) {
  const res = await api.put(`/admin/users/${userId}/admin`, { isAdmin })
  return res.data
}

export default api
