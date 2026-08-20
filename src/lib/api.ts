import axios, { AxiosError, type AxiosRequestConfig } from 'axios'

const DEFAULT_API_BASE_URL = import.meta.env.DEV
  ? 'http://localhost:4000/api/v1'
  : 'https://gatehood-backend-4lvi.onrender.com/api/v1'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL

// ── Token storage ────────────────────────────────────────────────────────
const ACCESS_KEY = 'gh_access_token'
const REFRESH_KEY = 'gh_refresh_token'
const USER_KEY = 'gh_user'
export const DEVICE_FINGERPRINT_KEY = 'gh_device_fingerprint'

export const tokenStore = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (accessToken: string, refreshToken: string) => {
    localStorage.setItem(ACCESS_KEY, accessToken)
    localStorage.setItem(REFRESH_KEY, refreshToken)
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
    localStorage.removeItem(USER_KEY)
  },
  getCachedUser: <T,>(): T | null => {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as T) : null
  },
  setCachedUser: (user: unknown) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
}

// Decode a JWT payload without verifying it — only ever used client-side to
// read non-secret claims (e.g. whether this access token carries a bound
// gate deviceId yet), never to trust it for authorization.
export function decodeJwt<T = Record<string, unknown>>(token: string): T | null {
  try {
    const [, payload] = token.split('.')
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

export function getOrCreateDeviceFingerprint(): string {
  let fp = localStorage.getItem(DEVICE_FINGERPRINT_KEY)
  if (!fp) {
    fp = `web-${crypto.randomUUID()}`
    localStorage.setItem(DEVICE_FINGERPRINT_KEY, fp)
  }
  return fp
}

// ── Axios instance ───────────────────────────────────────────────────────
export const api = axios.create({ baseURL: API_BASE_URL, timeout: 20000 })

api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export interface ApiErrorShape {
  code: string
  message: string
  details?: Record<string, string[]>
}

export class ApiRequestError extends Error {
  code: string
  status?: number
  details?: Record<string, string[]>
  constructor(shape: ApiErrorShape, status?: number) {
    super(shape.message)
    this.code = shape.code
    this.status = status
    this.details = shape.details
  }
}

let refreshPromise: Promise<string | null> | null = null

async function doRefresh(): Promise<string | null> {
  const refreshToken = tokenStore.getRefresh()
  if (!refreshToken) return null
  try {
    const res = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
    const { accessToken, refreshToken: newRefresh } = res.data.data
    tokenStore.set(accessToken, newRefresh)
    return accessToken
  } catch {
    tokenStore.clear()
    return null
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<{ success: false; error: ApiErrorShape }>) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined
    const status = error.response?.status
    const code = error.response?.data?.error?.code

    if (status === 401 && code === 'TOKEN_EXPIRED' && original && !original._retry) {
      original._retry = true
      if (!refreshPromise) refreshPromise = doRefresh().finally(() => (refreshPromise = null))
      const newAccess = await refreshPromise
      if (newAccess) {
        original.headers = { ...original.headers, Authorization: `Bearer ${newAccess}` }
        return api.request(original)
      }
      window.dispatchEvent(new CustomEvent('gatehood:logout'))
    }

    const shape: ApiErrorShape = error.response?.data?.error ?? {
      code: 'NETWORK_ERROR',
      message: error.message || 'Network error — is the API reachable?',
    }
    return Promise.reject(new ApiRequestError(shape, status))
  },
)

// ── Response envelope helpers ────────────────────────────────────────────
export interface Envelope<T> {
  success: true
  data: T
  meta?: PageMeta
}
export interface PageMeta {
  page: number
  limit: number
  total: number
  pages: number
}

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.get<Envelope<T>>(url, config)
  return res.data.data
}
export async function apiGetPage<T>(url: string, config?: AxiosRequestConfig): Promise<{ items: T[]; meta?: PageMeta }> {
  const res = await api.get<Envelope<T[]>>(url, config)
  return { items: res.data.data, meta: res.data.meta }
}
export async function apiPost<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.post<Envelope<T>>(url, body, config)
  return res.data.data
}
export async function apiPatch<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.patch<Envelope<T>>(url, body, config)
  return res.data.data
}
export async function apiPut<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.put<Envelope<T>>(url, body, config)
  return res.data.data
}
export async function apiDelete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.delete<Envelope<T>>(url, config)
  return res.data.data
}
