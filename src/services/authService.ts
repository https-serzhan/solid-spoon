import { resolveMock } from '@/services/mockApi'
import type { AuthSession, AuthUser } from '@/types/auth'

const AUTH_STORAGE_KEY = 'kundelik-auth-session'

interface SignInInput {
  username: string
  password: string
}

const mockUsers: Array<AuthUser & { password: string }> = [
  {
    id: 'session-student-1',
    username: '230103179',
    password: 'serzhan2006',
    fullName: 'Aruzhan Sarsenova',
    role: 'student',
    studentRecordId: 'student-101',
  },
  {
    id: 'session-student-2',
    username: '230103180',
    password: 'dias2006',
    fullName: 'Dias Nurgaliyev',
    role: 'student',
    studentRecordId: 'student-102',
  },
  {
    id: 'session-admin-1',
    username: 'admin',
    password: 'admin123',
    fullName: 'Portal Administrator',
    role: 'admin',
  },
]

export function readStoredSession() {
  const rawSession = window.localStorage.getItem(AUTH_STORAGE_KEY)

  if (!rawSession) {
    return null
  }

  try {
    return JSON.parse(rawSession) as AuthSession
  } catch {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    return null
  }
}

function storeSession(session: AuthSession | null) {
  if (!session) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
    return
  }

  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
}

export async function signInWithPassword({ username, password }: SignInInput) {
  const normalizedUsername = username.trim()
  const matchedUser = mockUsers.find(
    (user) => user.username === normalizedUsername && user.password === password,
  )

  if (!matchedUser) {
    await resolveMock(null)
    throw new Error('Invalid username or password.')
  }

  const session: AuthSession = {
    user: {
      id: matchedUser.id,
      username: matchedUser.username,
      fullName: matchedUser.fullName,
      role: matchedUser.role,
      studentRecordId: matchedUser.studentRecordId,
    },
  }

  storeSession(session)

  return resolveMock(session)
}

export function signOutSession() {
  storeSession(null)
}
