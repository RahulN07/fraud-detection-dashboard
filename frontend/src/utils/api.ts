import axios from 'axios'

type RiskType = 'low' | 'medium' | 'high'
type PredictData = Record<string, number>

const API_BASE = 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authAPI = {
  login: (username: string, password: string) => {
    const form = new FormData()
    form.append('username', username)
    form.append('password', password)

    return api.post('/api/auth/login', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  register: (data: {
    username: string
    email: string
    password: string
    role?: string
  }) => api.post('/api/auth/register', data),

  me: () => api.get('/api/auth/me'),
}

export const predictAPI = {
  predict: (data: PredictData) =>
    api.post('/api/predict/', data),

  sample: (risk_type: RiskType) =>
    api.post('/api/predict/sample', { risk_type }),

  batchUpload: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)

    return api.post('/api/predict/batch-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  history: (skip = 0, limit = 50) =>
    api.get(`/api/predict/history?skip=${skip}&limit=${limit}`),
}

export const analyticsAPI = {
  dashboard: () => api.get('/api/analytics/dashboard'),
  modelPerformance: () => api.get('/api/analytics/model-performance'),
}

export const transactionsAPI = {
  list: (skip = 0, limit = 50, fraudOnly?: boolean) => {
    const params = new URLSearchParams({
      skip: String(skip),
      limit: String(limit),
    })

    if (fraudOnly !== undefined) {
      params.append('fraud_only', String(fraudOnly))
    }

    return api.get(`/api/transactions/?${params}`)
  },

  get: (id: string) => api.get(`/api/transactions/${id}`),
}

export const reportsAPI = {
  list: () => api.get('/api/reports/'),

  summary: () => api.get('/api/reports/summary'),

  exportCSV: (params?: {
    date_from?: string
    date_to?: string
    fraud_only?: boolean
  }) => {
    const query = new URLSearchParams()

    if (params?.date_from) query.append('date_from', params.date_from)
    if (params?.date_to) query.append('date_to', params.date_to)
    if (params?.fraud_only) query.append('fraud_only', 'true')

    const token = localStorage.getItem('access_token')
    window.open(`${API_BASE}/api/reports/export/csv?${query}&token=${token}`, '_blank')
  },
}

export default api