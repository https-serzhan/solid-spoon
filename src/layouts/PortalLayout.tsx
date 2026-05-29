import { Menu } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import { portalTitle } from '@/app/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Avatar } from '@/components/ui/Avatar'
import { useStudentProfileQuery } from '@/services/usePortalQueries'

export function PortalLayout() {
  const studentQuery = useStudentProfileQuery()
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const location = useLocation()
  const isDashboardPage = location.pathname === '/dashboard'

  const systemDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date()),
    [],
  )

  return (
    <div className="app-frame">
      <div className="app-shell">
        <div className="sis-topbar">
          <div className="sis-brand">
            <button
              type="button"
              className="icon-button sis-mobile-trigger"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={16} />
            </button>
            <img src="/sdu-logo.png" alt="Portal logo" className="sis-brand__logo" />
            <div className="sis-brand__text">
              <div className="sis-brand__title">{portalTitle}</div>
            </div>
          </div>

          <div className="sis-identity">
            {!isDashboardPage ? (
              <>
                <table className="sis-identity__table">
                  <tbody>
                    <tr>
                      <td>Name Surname :</td>
                      <td>{studentQuery.data?.fullName ?? 'Loading...'}</td>
                    </tr>
                    <tr>
                      <td>Advisor :</td>
                      <td>{studentQuery.data?.mentor ?? 'Loading...'}</td>
                    </tr>
                    <tr>
                      <td>Program / Group :</td>
                      <td>
                        {studentQuery.data
                          ? `${studentQuery.data.department} / ${studentQuery.data.group}`
                          : 'Loading...'}
                      </td>
                    </tr>
                    <tr>
                      <td>Last Login Date :</td>
                      <td>{new Intl.DateTimeFormat('en-GB').format(new Date())}</td>
                    </tr>
                    <tr>
                      <td>System Date :</td>
                      <td>{systemDate}</td>
                    </tr>
                  </tbody>
                </table>

                <Avatar
                  src={studentQuery.data?.avatarUrl}
                  name={studentQuery.data?.fullName ?? 'Student'}
                  size="lg"
                />
              </>
            ) : null}
          </div>
        </div>

        <div className="sis-layout">
          <Sidebar />
          <Sidebar
            isMobile
            isOpen={isMobileSidebarOpen}
            onClose={() => setIsMobileSidebarOpen(false)}
          />

          <main className="app-main">
            <div className="app-main__container">
              <Outlet />
            </div>
          </main>
        </div>

        <footer className="sis-footer">SDU University © 2024</footer>
      </div>
    </div>
  )
}
