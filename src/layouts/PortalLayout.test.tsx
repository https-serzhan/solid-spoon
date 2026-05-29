import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { PortalLayout } from '@/layouts/PortalLayout'

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: { user: { role: 'student' } },
    signOut: vi.fn(),
  }),
}))

vi.mock('@/services/usePortalQueries', () => ({
  useStudentProfileQuery: () => ({
    data: {
      fullName: 'Aruzhan Sarsenova',
      mentor: 'Aizhan Saparovna',
      department: 'Secondary School',
      group: '10-B',
      avatarUrl: '/avatar.png',
    },
  }),
}))

vi.mock('@/components/ui/ThemeToggle', () => ({
  ThemeToggle: () => <div data-testid="theme-toggle">theme</div>,
}))

describe('PortalLayout', () => {
  it('does not render the theme toggle inside the topbar', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route element={<PortalLayout />}>
            <Route path="/profile" element={<div>Profile</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(container.querySelector('.sis-topbar [data-testid="theme-toggle"]')).toBeNull()
  })
})
