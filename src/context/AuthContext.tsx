import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { apiGet, apiPost, decodeJwt, getOrCreateDeviceFingerprint, tokenStore } from '../lib/api'
import type { User } from '../lib/types'

interface LoginInput {
  email?: string
  phone?: string
  password: string
}

interface RegisterInput {
  name: string
  email: string
  password: string
  phone: string
  role?: 'OWNER' | 'TENANT' | 'WATCHMAN'
  societyCode?: string
}

interface AuthTokens {
  accessToken: string
  refreshToken: string
}

interface AuthState {
  user: User | null
  loading: boolean
  deviceBound: boolean
}

interface AuthActions {
  login: (input: LoginInput) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => void
  bindDevice: (opts?: { label?: string; gate?: string }) => Promise<void>
  refreshMe: () => Promise<void>
}

const AuthContext = createContext<(AuthState & AuthActions) | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => tokenStore.getCachedUser<User>())
  const [loading, setLoading] = useState(true)
  const [deviceBound, setDeviceBound] = useState(false)

  const checkDeviceBound = useCallback(() => {
    const access = tokenStore.getAccess()
    if (!access) return setDeviceBound(false)
    const payload = decodeJwt<{ deviceId?: string | null }>(access)
    setDeviceBound(!!payload?.deviceId)
  }, [])

  const refreshMe = useCallback(async () => {
    if (!tokenStore.getAccess()) {
      setUser(null)
      return
    }
    try {
      const me = await apiGet<User>('/auth/me')
      setUser(me)
      tokenStore.setCachedUser(me)
    } catch {
      // leave cached user in place; interceptor already handles hard logout on refresh failure
    } finally {
      checkDeviceBound()
    }
  }, [checkDeviceBound])

  useEffect(() => {
    const init = async () => {
      if (tokenStore.getAccess()) await refreshMe()
      checkDeviceBound()
      setLoading(false)
    }
    init()

    const onLogout = () => {
      tokenStore.clear()
      setUser(null)
      setDeviceBound(false)
    }
    window.addEventListener('gatehood:logout', onLogout)
    return () => window.removeEventListener('gatehood:logout', onLogout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = useCallback(
    async (input: LoginInput) => {
      const out = await apiPost<{ user: User } & AuthTokens>('/auth/login', {
        email: input.email,
        phone: input.phone,
        password: input.password,
        device: { platform: 'web', fingerprint: getOrCreateDeviceFingerprint() },
      })
      tokenStore.set(out.accessToken, out.refreshToken)
      tokenStore.setCachedUser(out.user)
      setUser(out.user)
      checkDeviceBound()
      return out.user
    },
    [checkDeviceBound],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      const out = await apiPost<{ user: User } & AuthTokens>('/auth/register', input)
      tokenStore.set(out.accessToken, out.refreshToken)
      tokenStore.setCachedUser(out.user)
      setUser(out.user)
      checkDeviceBound()
      return out.user
    },
    [checkDeviceBound],
  )

  const logout = useCallback(() => {
    const refreshToken = tokenStore.getRefresh()
    apiPost('/auth/logout', { refreshToken }).catch(() => {})
    tokenStore.clear()
    setUser(null)
    setDeviceBound(false)
  }, [])

  const bindDevice = useCallback(
    async (opts?: { label?: string; gate?: string }) => {
      const out = await apiPost<AuthTokens & { device: unknown }>('/auth/device/bind', {
        deviceFingerprint: getOrCreateDeviceFingerprint(),
        label: opts?.label || 'Gate web console',
        gate: opts?.gate,
        platform: 'web',
      })
      tokenStore.set(out.accessToken, out.refreshToken)
      checkDeviceBound()
    },
    [checkDeviceBound],
  )

  const value = useMemo<AuthState & AuthActions>(
    () => ({ user, loading, deviceBound, login, register, logout, bindDevice, refreshMe }),
    [user, loading, deviceBound, login, register, logout, bindDevice, refreshMe],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
