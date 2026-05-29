import { Bell, Menu } from 'lucide-react'
import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'

import { primaryNavigation, secondaryNavigation } from '@/app/navigation'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import type { Student } from '@/types/portal'

interface HeaderProps {
  onMenuClick: () => void
  student?: Student
}

export function Header({ onMenuClick, student }: HeaderProps) {
  const location = useLocation()

  const currentLabel = useMemo(() => {
    const allRoutes = [...primaryNavigation, ...secondaryNavigation]
    return allRoutes.find((item) => item.to === location.pathname)?.label ?? 'Portal'
  }, [location.pathname])

  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }).format(new Date()),
    [],
  )

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-button topbar__menu"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <div>
          <p className="topbar__section">{currentLabel}</p>
          <h2 className="topbar__title">{todayLabel}</h2>
        </div>
      </div>

      <div className="topbar__actions">
        {student ? (
          <div className="topbar__student-pill">
            <span>{student.group}</span>
            <strong>{student.fullName}</strong>
          </div>
        ) : null}
        <button type="button" className="icon-button" aria-label="Notifications">
          <Bell size={18} />
        </button>
        <ThemeToggle />
      </div>
    </header>
  )
}
