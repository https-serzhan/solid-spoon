import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Sidebar } from '@/components/layout/Sidebar'

const mockUseAuth = vi.fn()

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}))

vi.mock('@/components/ui/ThemeToggle', () => ({
  ThemeToggle: () => <div data-testid="theme-toggle">theme</div>,
}))

describe('Sidebar', () => {
  beforeEach(() => {
    mockUseAuth.mockReset()
  })

  it('shows student navigation for student sessions', () => {
    mockUseAuth.mockReturnValue({
      session: { user: { role: 'student' } },
      signOut: vi.fn(),
    })

    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    )

    expect(screen.getByText('Homework')).toBeInTheDocument()
    expect(screen.queryByText('Students')).not.toBeInTheDocument()
    expect(screen.getByTestId('theme-toggle')).toBeInTheDocument()
  })

  it('shows admin functions instead of student navigation for admin sessions', () => {
    mockUseAuth.mockReturnValue({
      session: { user: { role: 'admin' } },
      signOut: vi.fn(),
    })

    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    )

    expect(screen.queryByText('Homework')).not.toBeInTheDocument()
    expect(screen.getByText('Students')).toBeInTheDocument()
    expect(screen.getByText('Attendance')).toBeInTheDocument()
    expect(screen.getByText('Announcements')).toBeInTheDocument()
  })
})
