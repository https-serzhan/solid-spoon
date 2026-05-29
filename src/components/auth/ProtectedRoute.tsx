import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { getDefaultRouteForRole } from '@/app/navigation'
import { useAuth } from '@/hooks/useAuth'
import type { UserRole } from '@/types/auth'

interface ProtectedRouteProps {
  roles?: UserRole[]
}

export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { isAuthenticated, session } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (roles && (!session || !roles.includes(session.user.role))) {
    return <Navigate to={session ? getDefaultRouteForRole(session.user.role) : '/login'} replace />
  }

  return <Outlet />
}
