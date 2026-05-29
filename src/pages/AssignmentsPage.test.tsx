import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import AssignmentsPage from '@/pages/AssignmentsPage'

vi.mock('@/services/usePortalQueries', () => ({
  useAssignmentsQuery: () => ({
    isPending: false,
    isError: false,
    data: [
      {
        id: 'assignment-1',
        subjectId: 'algebra',
        subjectName: 'Algebra',
        title: 'Quadratic Equations Worksheet',
        description: 'Solve the worksheet.',
        teacherName: 'Dana Orazbayeva',
        deadline: '2026-06-02T23:59:00+05:00',
        maxScore: 100,
        status: 'pending',
        attachments: ['Worksheet.pdf'],
      },
    ],
    refetch: vi.fn(),
  }),
}))

vi.mock('@/services/portalService', () => ({
  submitAssignment: vi.fn(),
}))

describe('AssignmentsPage', () => {
  it('clears the file input value after deleting a selected file so the same file can be chosen again', () => {
    const queryClient = new QueryClient()
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <AssignmentsPage />
      </QueryClientProvider>,
    )

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['essay'], 'essay.pdf', { type: 'application/pdf' })

    Object.defineProperty(input, 'value', {
      configurable: true,
      writable: true,
      value: 'C:\\fakepath\\essay.pdf',
    })

    fireEvent.change(input, { target: { files: [file] } })

    expect(screen.getByText('essay.pdf')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete essay.pdf' }))

    const refreshedInput = container.querySelector('input[type="file"]') as HTMLInputElement

    expect(refreshedInput.value).toBe('')

    fireEvent.change(refreshedInput, { target: { files: [file] } })

    expect(screen.getAllByText('essay.pdf')).toHaveLength(1)
  })
})
