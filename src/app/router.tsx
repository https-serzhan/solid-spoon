import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { getDefaultRouteForRole } from '@/app/navigation'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { RouteLoader } from '@/components/ui/RouteLoader'
import { useAuth } from '@/hooks/useAuth'
import { PortalLayout } from '@/layouts/PortalLayout'

const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const GradesPage = lazy(() => import('@/pages/GradesPage'))
const SchedulePage = lazy(() => import('@/pages/SchedulePage'))
const AssignmentsPage = lazy(() => import('@/pages/AssignmentsPage'))
const AttendancePage = lazy(() => import('@/pages/AttendancePage'))
const MessagesPage = lazy(() => import('@/pages/MessagesPage'))
const FilesPage = lazy(() => import('@/pages/FilesPage'))
const ExamsPage = lazy(() => import('@/pages/ExamsPage'))
const AdminPage = lazy(() => import('@/pages/AdminPage'))
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

function RoleIndexRedirect() {
  const { session } = useAuth()

  if (!session) {
    return <Navigate to="/login" replace />
  }

  return <Navigate to={getDefaultRouteForRole(session.user.role)} replace />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<PortalLayout />}>
              <Route index element={<RoleIndexRedirect />} />
              <Route element={<ProtectedRoute roles={['student']} />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/grades" element={<GradesPage />} />
                <Route path="/schedule" element={<SchedulePage />} />
                <Route path="/assignments" element={<AssignmentsPage />} />
                <Route path="/attendance" element={<AttendancePage />} />
                <Route path="/messages" element={<MessagesPage />} />
                <Route path="/files" element={<FilesPage />} />
                <Route path="/exams" element={<ExamsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="/admin" element={<Navigate to="/admin/students" replace />} />
                <Route path="/admin/:section" element={<AdminPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
