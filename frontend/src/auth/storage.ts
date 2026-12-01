import { createLocalStore } from '../utils/localStore.ts'
import type { AuthSession } from './types.ts'

function parseSession(raw: string | null): AuthSession | null {
  if (!raw) return null
  try {
    const session = JSON.parse(raw) as AuthSession
    return new Date(session.expiresAt).getTime() > Date.now() ? session : null
  } catch {
    return null
  }
}

export const sessionStore = createLocalStore<AuthSession | null>('watercolor.auth', parseSession, null)

export function loadSession(): AuthSession | null {
  return typeof window === 'undefined' ? null : sessionStore.getSnapshot()
}

export function saveSession(session: AuthSession) {
  sessionStore.write(JSON.stringify(session))
}

export function clearSession() {
  sessionStore.write(null)
}
