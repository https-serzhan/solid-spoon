export type UserRole = 'student' | 'admin'

export interface AuthUser {
  id: string
  username: string
  fullName: string
  role: UserRole
  studentRecordId?: string
}

export interface AuthSession {
  user: AuthUser
}
