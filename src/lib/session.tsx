import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { ApiError, request } from './api'

const STORAGE_KEY = 'wbt_admin_token'

interface AuthContextValue {
  token: string
  signIn: (key: string) => Promise<void>
  signOut: () => void
  call: <T>(method: string, path: string, body?: unknown) => Promise<T>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(STORAGE_KEY) ?? '')

  const signOut = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setToken('')
  }, [])

  const signIn = useCallback(async (key: string) => {
    const r = await request<{ token: string }>('POST', '/auth/admin', { body: { key } })
    sessionStorage.setItem(STORAGE_KEY, r.token)
    setToken(r.token)
    // makes sure the database tables exist (safe to repeat)
    await request('POST', '/admin/init', { token: r.token })
  }, [])

  const call = useCallback(
    async <T,>(method: string, path: string, body?: unknown): Promise<T> => {
      try {
        return await request<T>(method, path, { token, body })
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) signOut()
        throw e
      }
    },
    [token, signOut],
  )

  const value = useMemo(() => ({ token, signIn, signOut, call }), [token, signIn, signOut, call])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('AuthProvider is missing')
  return ctx
}
