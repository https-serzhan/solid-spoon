import { LogOut, NotebookPen, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import {
  getHomeNavigationItem,
  getNavigationSections,
  portalGuideHref,
  portalTitle,
} from '@/app/navigation'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from '@/hooks/useAuth'

interface SidebarProps {
  isMobile?: boolean
  isOpen?: boolean
  onClose?: () => void
}

export function Sidebar({
  isMobile = false,
  isOpen = true,
  onClose,
}: SidebarProps) {
  const { session, signOut } = useAuth()
  const role = session?.user.role ?? 'student'
  const visibleSections = getNavigationSections(role)
  const homeItem = getHomeNavigationItem(role)
  const HomeIcon = homeItem.icon

  const sidebar = (
    <aside
      className={[
        'sidebar',
        isMobile ? 'sidebar--mobile' : '',
        isOpen ? 'sidebar--open' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="sidebar__portal-link">
        <NotebookPen size={16} />
        <a href={portalGuideHref} target="_blank" rel="noreferrer">
          Portal Guideline
        </a>
        {isMobile ? (
          <button
            type="button"
            className="icon-button sidebar__close"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        ) : null}
      </div>

      <NavLink
        to={homeItem.to}
        className={({ isActive }) =>
          ['sis-nav-link', isActive ? 'sis-nav-link--active' : '']
            .filter(Boolean)
            .join(' ')
        }
        onClick={onClose}
      >
        <HomeIcon size={15} />
        <span>{homeItem.label}</span>
      </NavLink>

      {visibleSections.map((section) => (
        <div key={section.title} className="sidebar__group">
          <div className="sidebar__group-title">{section.title}</div>
          <div className="sidebar__group-items">
            {section.items.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  ['sis-nav-link', isActive ? 'sis-nav-link--active' : '']
                    .filter(Boolean)
                    .join(' ')
                }
                onClick={onClose}
              >
                <Icon size={15} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}

      <div className="sidebar__signout">
        <div className="sidebar__theme">
          <ThemeToggle />
        </div>
        <button
          type="button"
          className="sis-nav-link sis-nav-link--button"
          onClick={signOut}
        >
          <LogOut size={15} />
          <span>[ Sign out ]</span>
        </button>
      </div>

      <div className="sidebar__title">{portalTitle}</div>
    </aside>
  )

  if (!isMobile) {
    return sidebar
  }

  return (
    <>
      <div
        className={['sidebar-backdrop', isOpen ? 'sidebar-backdrop--visible' : '']
          .filter(Boolean)
          .join(' ')}
        onClick={onClose}
        aria-hidden="true"
      />
      {sidebar}
    </>
  )
}
