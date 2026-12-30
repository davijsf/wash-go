import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { api, TOKEN_KEY } from '../lib/api'
import type {
  AuthResponse,
  LoginPayload,
  Me,
  RegisterPayload,
} from '../types'

interface AuthContextValue {
  user: Me | null
  loading: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null)
  const [loading, setLoading] = useState(
    () => localStorage.getItem(TOKEN_KEY) !== null,
  )

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
    setLoading(false)
  }, [])

  const loadMe = useCallback(async () => {
    const { data } = await api.get<Me>('/api/auth/me')
    setUser(data)
    return data
  }, [])

  // Valida a sessão somente quando existe um token salvo
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)

    if (!token) {
      setLoading(false)
      return
    }

    loadMe()
      .catch(() => {
        logout()
      })
      .finally(() => {
        setLoading(false)
      })
  }, [loadMe, logout])

  const authenticate = useCallback(
    async (request: Promise<{ data: AuthResponse }>) => {
      const { data } = await request

      localStorage.setItem(TOKEN_KEY, data.token)

      try {
        await loadMe()
      } catch (error) {
        logout()
        throw error
      }
    },
    [loadMe, logout],
  )

  const login = useCallback(
    (payload: LoginPayload) =>
      authenticate(api.post<AuthResponse>('/api/auth/login', payload)),
    [authenticate],
  )

  const register = useCallback(
    (payload: RegisterPayload) =>
      authenticate(api.post<AuthResponse>('/api/auth/register', payload)),
    [authenticate],
  )

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshUser: async () => {
        await loadMe()
      },
    }),
    [user, loading, login, register, logout, loadMe ],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)

  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  }

  return ctx
}
