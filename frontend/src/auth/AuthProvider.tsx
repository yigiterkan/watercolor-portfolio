import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import * as authApi from '../api/auth.ts'
import { setUnauthorizedHandler } from '../api/client.ts'
import { AuthContext, type AuthContextValue } from './AuthContext.ts'
import { useHydrated } from '../utils/useHydrated.ts'
import { clearSession, saveSession, sessionStore } from './storage.ts'
import type { AuthSession } from './types.ts'

function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot, sessionStore.getServerSnapshot)
  const ready = useHydrated()

  const [signedOutByUser, setSignedOutByUser] = useState(false)

  const startSession = useCallback((next: AuthSession) => {
    setSignedOutByUser(false)
    saveSession(next)
  }, [])

  // Süre dolması ya da API'nin token'ı reddetmesi
  const logout = useCallback(() => clearSession(), [])

  // Kullanıcının kendi çıkışı: bayrak, oturum silinmeden önce işlenir.
  const signOut = useCallback(() => {
    flushSync(() => setSignedOutByUser(true))
    clearSession()
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  useEffect(() => {
    if (!session) return

    const remaining = new Date(session.expiresAt).getTime() - Date.now()
    const timer = setTimeout(logout, Math.max(remaining, 0))
    return () => clearTimeout(timer)
  }, [session, logout])

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      signedOutByUser,
      user: session?.user ?? null,
      isAdmin: session?.user.roles.includes('Admin') ?? false,
      login: async (input) => startSession(await authApi.login(input)),
      register: async (input) => startSession(await authApi.register(input)),
      logout: signOut,
    }),
    [ready, signedOutByUser, session, startSession, signOut],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export default AuthProvider
