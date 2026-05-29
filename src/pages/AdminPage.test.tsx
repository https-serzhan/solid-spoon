import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import AdminPage from '@/pages/AdminPage'

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: 'session-admin-1',
        username: 'admin',
        fullName: 'Portal Administrator',
        role: 'admin',
      },
    },
  }),
}))

const student = {
  id: 'student-101',
  fullName: 'Aruzhan Sarsenova',
  group: '10-B',
  department: 'Secondary School',
  year: 10,
  studentId: 'KD-10B-058',
  subjectIds: ['algebra'],
  avatarUrl: '/avatar.png',
  mentor: 'Aizhan Saparovna',
  campus: 'Morning shift',
  contact: {
    email: 'aruzhan@example.com',
    phone: '+7 777 000 00 00',
    address: 'Almaty',
    emergencyContact: 'Mother',
  },
}

const secondStudent = {
  id: 'student-102',
  fullName: 'Dias Nurgaliyev',
  group: '10-A',
  department: 'Secondary School',
  year: 10,
  studentId: 'KD-10A-031',
  subjectIds: ['algebra'],
  avatarUrl: '/avatar-2.png',
  mentor: 'Aizhan Saparovna',
  campus: 'Morning shift',
  contact: {
    email: 'dias@example.com',
    phone: '+7 777 000 00 01',
    address: 'Almaty',
    emergencyContact: 'Father',
  },
}

const queryState = {
  isPending: false,
  isError: false,
  refetch: vi.fn(),
}

vi.mock('@/services/usePortalQueries', () => ({
  useStudentProfileQuery: () => ({ ...queryState, data: student }),
  usePortalDatasetQuery: () => ({
    ...queryState,
    data: {
      student,
      students: [student, secondStudent],
      subjects: [{ id: 'algebra', name: 'Algebra', code: 'ALG', teacherName: 'Dana', credits: 5, classroom: '101' }],
      grades: [],
      schedule: [],
      assignments: [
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
          submissions: [
            {
              studentId: 'student-101',
              submittedAt: '2026-05-29T12:00:00+05:00',
              comment: 'Please check the second page for the worked solutions.',
              files: [{ id: 'file-1', name: 'quadratic-solutions.pdf', size: '1.2 MB' }],
            },
          ],
        },
      ],
      attendance: {
        attended: 0,
        missed: 0,
        late: 0,
        total: 0,
        percentage: 0,
        streak: 0,
        records: [{ subjectId: 'algebra', subjectName: 'Algebra', attended: 0, missed: 0, late: 0, total: 0 }],
      },
      attendanceByStudent: {
        'student-101': {
          attended: 0,
          missed: 0,
          late: 0,
          total: 0,
          percentage: 0,
          streak: 0,
          records: [{ subjectId: 'algebra', subjectName: 'Algebra', attended: 0, missed: 0, late: 0, total: 0 }],
        },
        'student-102': {
          attended: 12,
          missed: 1,
          late: 0,
          total: 13,
          percentage: 92.3,
          streak: 3,
          records: [{ subjectId: 'algebra', subjectName: 'Algebra', attended: 12, missed: 1, late: 0, total: 13 }],
        },
      },
      messages: { channels: [], messages: [] },
      files: [],
      exams: [],
      announcements: [],
      news: [],
    },
  }),
  useStudentsQuery: () => ({ ...queryState, data: [student, secondStudent] }),
  useSubjectsQuery: () => ({
    ...queryState,
    data: [{ id: 'algebra', name: 'Algebra', code: 'ALG', teacherName: 'Dana', credits: 5, classroom: '101' }],
  }),
  useScheduleQuery: () => ({ ...queryState, data: [] }),
  useAttendanceQuery: () => ({
    ...queryState,
    data: {
      attended: 0,
      missed: 0,
      late: 0,
      total: 0,
      percentage: 0,
      streak: 0,
      records: [{ subjectId: 'algebra', subjectName: 'Algebra', attended: 0, missed: 0, late: 0, total: 0 }],
    },
  }),
  useFilesQuery: () => ({ ...queryState, data: [] }),
  useExamsQuery: () => ({ ...queryState, data: [] }),
  useAnnouncementsQuery: () => ({ ...queryState, data: [] }),
}))

vi.mock('@/services/portalService', async () => {
  const actual = await vi.importActual<typeof import('@/services/portalService')>('@/services/portalService')
  return {
    ...actual,
    addStudent: vi.fn(),
    updateAttendance: vi.fn(),
    addScheduleItem: vi.fn(),
    addGrade: vi.fn(),
    addAssignment: vi.fn(),
    reviewAssignment: vi.fn(),
    addFile: vi.fn(),
    addExam: vi.fn(),
    addAnnouncement: vi.fn(),
    resetPortalData: vi.fn(),
  }
})

describe('AdminPage', () => {
  it('shows the submitted files and student comment while reviewing an assignment', () => {
    const queryClient = new QueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/admin/assignments']}>
          <Routes>
            <Route path="/admin/:section" element={<AdminPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByText('quadratic-solutions.pdf')).toBeInTheDocument()
    expect(
      screen.getByText('Please check the second page for the worked solutions.'),
    ).toBeInTheDocument()
  })

  it('lets admins switch the attendance form between students', () => {
    const queryClient = new QueryClient()

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/admin/attendance']}>
          <Routes>
            <Route path="/admin/:section" element={<AdminPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const studentSelect = screen.getByDisplayValue('Aruzhan Sarsenova - KD-10B-058')
    fireEvent.change(studentSelect, { target: { value: 'student-102' } })

    expect(screen.getByDisplayValue('Dias Nurgaliyev - KD-10A-031')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('13')).toBeInTheDocument()
  })
})
