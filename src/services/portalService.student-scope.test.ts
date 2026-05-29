import { beforeEach, describe, expect, it } from 'vitest'

import { getDefaultPortalDataset } from '@/services/portalRepository'
import {
  getAssignments,
  getAttendance,
  getExams,
  getFiles,
  getSchedule,
  getStudentProfile,
  getSubjects,
} from '@/services/portalService'

describe('portalService student scoping', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.localStorage.setItem(
      'kundelik-portal-dataset',
      JSON.stringify(getDefaultPortalDataset()),
    )
  })

  it('returns only the signed-in student profile, subjects, and subject-linked records', async () => {
    window.localStorage.setItem(
      'kundelik-auth-session',
      JSON.stringify({
        user: {
          id: 'session-student-2',
          username: '230103180',
          fullName: 'Dias Nurgaliyev',
          role: 'student',
          studentRecordId: 'student-102',
        },
      }),
    )

    const [student, subjects, schedule, assignments, attendance, files, exams] = await Promise.all([
      getStudentProfile(),
      getSubjects(),
      getSchedule(),
      getAssignments(),
      getAttendance(),
      getFiles(),
      getExams(),
    ])

    expect(student.id).toBe('student-102')
    expect(subjects.map((subject) => subject.id)).toEqual([
      'algebra',
      'kazakh',
      'informatics',
      'physics',
    ])
    expect(schedule.every((item) => subjects.some((subject) => subject.id === item.subjectId))).toBe(true)
    expect(assignments.every((item) => subjects.some((subject) => subject.id === item.subjectId))).toBe(true)
    expect(attendance.records.map((record) => record.subjectId)).toEqual([
      'algebra',
      'kazakh',
      'informatics',
      'physics',
    ])
    expect(files.map((item) => item.subjectName)).toEqual([
      'Algebra',
      'Kazakh Language and Literature',
      'Informatics',
      'Physics',
    ])
    expect(exams.map((item) => item.subjectName)).toEqual(['Algebra', 'Physics'])
  })

  it('keeps the full subject catalog available for admins', async () => {
    window.localStorage.setItem(
      'kundelik-auth-session',
      JSON.stringify({
        user: {
          id: 'session-admin-1',
          username: 'admin',
          fullName: 'Portal Administrator',
          role: 'admin',
        },
      }),
    )

    const subjects = await getSubjects()

    expect(subjects).toHaveLength(6)
  })
})
