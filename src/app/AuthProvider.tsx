import { useMemo, useState, type PropsWithChildren } from 'react'

import { AuthContext } from '@/app/auth-context'
import { readStoredSession, signInWithPassword, signOutSession } from '@/services/authService'
import type { AuthSession } from '@/types/auth'

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession())

  const value = useMemo(
    () => ({
      session,
      isAuthenticated: session !== null,
      signIn: async (username: string, password: string) => {
        const nextSession = await signInWithPassword({ username, password })
        setSession(nextSession)
      },
      signOut: () => {
        signOutSession()
        setSession(null)
      },
    }),
    [session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
