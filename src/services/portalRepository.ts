import { portalDataset } from '@/data/mock/portal'
import type { Attendance, PortalDataset, Student, Subject } from '@/types/portal'

const STORAGE_KEY = 'kundelik-portal-dataset'

function cloneDataset(dataset: PortalDataset) {
  return structuredClone(dataset)
}

function buildEmptyAttendance(subjects: Subject[]): Attendance {
  return {
    attended: 0,
    missed: 0,
    late: 0,
    total: 0,
    percentage: 0,
    streak: 0,
    records: subjects.map((subject) => ({
      subjectId: subject.id,
      subjectName: subject.name,
      attended: 0,
      missed: 0,
      late: 0,
      total: 0,
    })),
  }
}

function normalizeAttendance(attendance: Attendance, subjectIds: string[]): Attendance {
  const records = attendance.records.filter((record) => subjectIds.includes(record.subjectId))
  const attended = records.reduce((sum, record) => sum + record.attended, 0)
  const missed = records.reduce((sum, record) => sum + record.missed, 0)
  const late = records.reduce((sum, record) => sum + record.late, 0)
  const total = records.reduce((sum, record) => sum + record.total, 0)

  return {
    ...attendance,
    attended,
    missed,
    late,
    total,
    percentage: total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0,
    records,
  }
}

function deriveSubjectIdsForStudent(
  student: Student,
  grades: PortalDataset['grades'],
  attendance: Attendance | undefined,
) {
  const gradeSubjectIds = grades
    .filter((grade) => grade.studentId === student.id)
    .map((grade) => grade.subjectId)
  const attendanceSubjectIds = attendance?.records.map((record) => record.subjectId) ?? []

  return [...new Set([...(student.subjectIds ?? []), ...gradeSubjectIds, ...attendanceSubjectIds])]
}

function isQuotaExceededError(error: unknown) {
  if (!error || typeof error !== 'object') {
    return false
  }

  const storageError = error as { name?: string; code?: number; message?: string }

  return (
    storageError.name === 'QuotaExceededError' ||
    storageError.code === 22 ||
    storageError.code === 1014 ||
    storageError.message?.toLowerCase().includes('quota') === true
  )
}

function normalizePortalDataset(dataset: PortalDataset): PortalDataset {
  const activeStudentId = dataset.student.id
  const attendanceByStudent = dataset.attendanceByStudent ?? {}
  const students = dataset.students.map((student) => {
    const matchingAttendance =
      attendanceByStudent[student.id] ??
      (student.id === activeStudentId ? dataset.attendance : undefined)

    return {
      ...student,
      subjectIds: deriveSubjectIdsForStudent(student, dataset.grades, matchingAttendance),
    }
  })
  const subjectsById = new Map(dataset.subjects.map((subject) => [subject.id, subject]))

  return {
    ...dataset,
    student:
      students.find((student) => student.id === dataset.student.id) ?? {
        ...dataset.student,
        subjectIds: deriveSubjectIdsForStudent(
          dataset.student,
          dataset.grades,
          attendanceByStudent[dataset.student.id] ?? dataset.attendance,
        ),
      },
    students,
    grades: dataset.grades.map((grade) => ({
      ...grade,
      studentId: grade.studentId ?? activeStudentId,
    })),
    assignments: dataset.assignments.map((assignment) => {
      const submissions =
        assignment.submissions?.map((submission) => ({
          ...submission,
          files: submission.files ?? [],
        })) ??
        (assignment.submittedAt || assignment.awardedScore !== undefined || assignment.reviewedAt
          ? [
              {
                studentId: activeStudentId,
                submittedAt: assignment.submittedAt ?? new Date().toISOString(),
                comment: assignment.submissionComment,
                files: assignment.submittedFiles ?? [],
                awardedScore: assignment.awardedScore,
                reviewNote: assignment.reviewNote,
                reviewedAt: assignment.reviewedAt,
              },
            ]
          : [])

      return {
        ...assignment,
        submissions,
      }
    }),
    attendanceByStudent: Object.fromEntries(
      students.map((student) => {
        const scopedSubjects = student.subjectIds
          .map((subjectId) => subjectsById.get(subjectId))
          .filter((subject): subject is Subject => Boolean(subject))
        const normalizedAttendance =
          attendanceByStudent[student.id] ??
          (student.id === activeStudentId ? dataset.attendance : buildEmptyAttendance(scopedSubjects))

        return [
          student.id,
          normalizeAttendance(normalizedAttendance, student.subjectIds),
        ]
      }),
    ),
  }
}

function isPortalDataset(value: unknown): value is PortalDataset {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<PortalDataset>

  return (
    candidate.student !== undefined &&
    Array.isArray(candidate.students) &&
    Array.isArray(candidate.subjects) &&
    Array.isArray(candidate.grades) &&
    Array.isArray(candidate.schedule) &&
    Array.isArray(candidate.assignments) &&
    candidate.attendance !== undefined &&
    (candidate.attendanceByStudent === undefined ||
      (candidate.attendanceByStudent !== null && typeof candidate.attendanceByStudent === 'object')) &&
    candidate.messages !== undefined &&
    Array.isArray(candidate.files) &&
    Array.isArray(candidate.exams) &&
    Array.isArray(candidate.announcements) &&
    Array.isArray(candidate.news)
  )
}

export function getDefaultPortalDataset() {
  return normalizePortalDataset(cloneDataset(portalDataset))
}

export function readPortalDataset(): PortalDataset {
  const storedValue = window.localStorage.getItem(STORAGE_KEY)

  if (!storedValue) {
    const dataset = getDefaultPortalDataset()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset))
    return dataset
  }

  try {
    const parsedValue = JSON.parse(storedValue) as unknown

    if (isPortalDataset(parsedValue)) {
      const normalizedDataset = normalizePortalDataset(parsedValue)
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedDataset))
      } catch (error) {
        if (!isQuotaExceededError(error)) {
          throw error
        }
      }
      return normalizedDataset
    }
  } catch {
    // Ignore malformed local storage and restore defaults.
  }

  const dataset = getDefaultPortalDataset()
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset))
  return dataset
}

export function writePortalDataset(dataset: PortalDataset) {
  const normalizedDataset = normalizePortalDataset(dataset)

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedDataset))
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error('The profile photo is too large to save locally. Choose a smaller image.')
    }

    throw error
  }

  return normalizedDataset
}

export function updatePortalDataset(
  updater: (dataset: PortalDataset) => PortalDataset,
) {
  const currentDataset = readPortalDataset()
  const nextDataset = updater(cloneDataset(currentDataset))
  return writePortalDataset(nextDataset)
}

export function resetPortalDataset() {
  const dataset = getDefaultPortalDataset()
  return writePortalDataset(dataset)
}
