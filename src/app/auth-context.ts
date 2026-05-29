import { createContext } from 'react'

import type { AuthSession } from '@/types/auth'

export interface AuthContextValue {
  session: AuthSession | null
  isAuthenticated: boolean
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
