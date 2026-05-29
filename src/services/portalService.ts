import { resolveMock } from '@/services/mockApi'
import { readStoredSession } from '@/services/authService'
import {
  readPortalDataset,
  resetPortalDataset as resetStoredPortalDataset,
  updatePortalDataset,
} from '@/services/portalRepository'
import { reduceAvatarForStorage } from '@/utils/avatar'
import type {
  Announcement,
  Assignment,
  AssignmentSubmission,
  Attendance,
  AttendanceRecord,
  Exam,
  FileCategory,
  FileItem,
  Grade,
  ScheduleItem,
  SubmissionFile,
  Student,
} from '@/types/portal'

export interface CreateScheduleInput {
  day: ScheduleItem['day']
  subjectId: string
  startTime: string
  endTime: string
  classroom: string
  teacherName: string
  mode: ScheduleItem['mode']
  sessionType: ScheduleItem['sessionType']
}

export interface CreateGradeInput {
  studentId: string
  subjectId: string
  coursework: number
  midterm: number
  final: number
}

export interface CreateStudentInput {
  fullName: string
  group: string
  department: string
  year: number
  studentId: string
  avatarUrl?: string
  mentor: string
  campus: string
  contact: Student['contact']
}

export interface CreateAssignmentInput {
  subjectId: string
  title: string
  description: string
  teacherName: string
  deadline: string
  maxScore: number
  status: Assignment['status']
  attachments: string[]
}

export interface ReviewAssignmentInput {
  assignmentId: string
  studentId: string
  awardedScore: number
  reviewNote: string
}

export interface SubmitAssignmentInput {
  assignmentId: string
  comment: string
  files: SubmissionFile[]
}

export interface UpdateAttendanceInput {
  studentId: string
  subjectId: string
  attended: number
  missed: number
  late: number
}

export interface CreateFileInput {
  subjectId: string
  title: string
  category: FileCategory
  size: string
  type: string
  url: string
}

export interface CreateExamInput {
  subjectName: string
  date: string
  time: string
  classroom: string
  teacherName: string
  status: Exam['status']
  result?: number
  notes?: string
}

export interface CreateAnnouncementInput {
  title: string
  body: string
  author: string
  priority: Announcement['priority']
  audience: string
}

export interface UpdateStudentAvatarInput {
  avatarUrl: string
}

const AVATAR_STORAGE_ERROR =
  'The profile photo is too large to save locally. Choose a smaller image.'

function getDataset() {
  return readPortalDataset()
}

function getSession() {
  return readStoredSession()
}

function isAdminSession() {
  return getSession()?.user.role === 'admin'
}

function getActiveStudentId() {
  const dataset = getDataset()
  const sessionStudentId = getSession()?.user.studentRecordId

  if (sessionStudentId && dataset.students.some((student) => student.id === sessionStudentId)) {
    return sessionStudentId
  }

  return dataset.student.id
}

function getStudentById(studentId: string) {
  return getDataset().students.find((student) => student.id === studentId)
}

function getVisibleSubjectsForStudent(studentId: string) {
  const dataset = getDataset()
  const student = dataset.students.find((item) => item.id === studentId)

  if (!student) {
    return []
  }

  return dataset.subjects.filter((subject) => student.subjectIds.includes(subject.id))
}

function getVisibleSubjectIdsForStudent(studentId: string) {
  return new Set(getVisibleSubjectsForStudent(studentId).map((subject) => subject.id))
}

function getVisibleSubjectNamesForStudent(studentId: string) {
  return new Set(getVisibleSubjectsForStudent(studentId).map((subject) => subject.name))
}

function buildId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

function calculateLetterGrade(total: number): Grade['letter'] {
  if (total >= 95) return 'A'
  if (total >= 90) return 'A-'
  if (total >= 85) return 'B+'
  if (total >= 80) return 'B'
  if (total >= 75) return 'B-'
  if (total >= 70) return 'C+'
  if (total >= 65) return 'C'
  if (total >= 60) return 'C-'
  if (total >= 55) return 'D+'
  if (total >= 50) return 'D'
  return 'F'
}

function calculateTotalGrade(coursework: number, midterm: number, final: number) {
  return Math.round(coursework * 0.3 + midterm * 0.3 + final * 0.4)
}

function validateScore(value: number, label: string, min = 0, max = 100) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be between ${min} and ${max}.`)
  }
}

function validateRequiredText(value: string, label: string) {
  if (!value.trim()) {
    throw new Error(`${label} is required.`)
  }
}

function validateDate(value: string, label: string) {
  const parsedValue = new Date(value)

  if (Number.isNaN(parsedValue.getTime())) {
    throw new Error(`${label} is invalid.`)
  }

  return parsedValue
}

function getCurrentMinuteStart() {
  const currentDate = new Date()
  currentDate.setSeconds(0, 0)
  return currentDate
}

function validateCurrentOrFutureDateTime(value: string, label: string) {
  validateRequiredText(value, label)

  if (validateDate(value, label).getTime() < getCurrentMinuteStart().getTime()) {
    throw new Error(`${label} cannot be in the past.`)
  }
}

function getAssignmentSubmission(assignment: Assignment, studentId: string) {
  return assignment.submissions?.find((submission) => submission.studentId === studentId)
}

function getAssignmentStatus(assignment: Assignment, submission?: AssignmentSubmission) {
  if (submission?.reviewedAt || submission?.awardedScore !== undefined) {
    return 'reviewed' as const
  }

  if (submission?.submittedAt) {
    return 'submitted' as const
  }

  return new Date(assignment.deadline).getTime() < Date.now() ? ('late' as const) : ('pending' as const)
}

export function resolveAssignmentForStudent(assignment: Assignment, studentId: string): Assignment {
  const submission = getAssignmentSubmission(assignment, studentId)

  return {
    ...assignment,
    status: getAssignmentStatus(assignment, submission),
    submittedAt: submission?.submittedAt,
    submissionComment: submission?.comment,
    submittedFiles: submission?.files ?? [],
    awardedScore: submission?.awardedScore,
    reviewNote: submission?.reviewNote,
    reviewedAt: submission?.reviewedAt,
  }
}

function calculateAttendanceSummary(records: AttendanceRecord[]) {
  const attended = records.reduce((sum, record) => sum + record.attended, 0)
  const missed = records.reduce((sum, record) => sum + record.missed, 0)
  const late = records.reduce((sum, record) => sum + record.late, 0)
  const total = records.reduce((sum, record) => sum + record.total, 0)

  return {
    attended,
    missed,
    late,
    total,
    percentage: total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0,
  }
}

function buildAttendanceFromDataset(
  dataset: ReturnType<typeof readPortalDataset>,
  studentId: string,
): Attendance {
  const attendance = dataset.attendanceByStudent[studentId]
  const student = dataset.students.find((item) => item.id === studentId)

  if (attendance) {
    return attendance
  }

  const records = dataset.subjects
    .filter((subject) => student?.subjectIds.includes(subject.id))
    .map((subject) => ({
      subjectId: subject.id,
      subjectName: subject.name,
      attended: 0,
      missed: 0,
      late: 0,
      total: 0,
    }))

  return {
    attended: 0,
    missed: 0,
    late: 0,
    total: 0,
    percentage: 0,
    streak: 0,
    records,
  }
}

function buildAttendanceForStudent(studentId: string) {
  return buildAttendanceFromDataset(getDataset(), studentId)
}

export async function getPortalDataset() {
  return resolveMock(getDataset())
}

export function getStudentProfile() {
  const studentId = getActiveStudentId()
  const student = getStudentById(studentId) ?? getDataset().student
  return resolveMock(student)
}

export function getStudents() {
  return resolveMock(getDataset().students)
}

export function getSubjects() {
  if (isAdminSession()) {
    return resolveMock(getDataset().subjects)
  }

  return resolveMock(getVisibleSubjectsForStudent(getActiveStudentId()))
}

export function getGrades() {
  const studentId = getActiveStudentId()
  return resolveMock(getDataset().grades.filter((grade) => grade.studentId === studentId))
}

export function getSchedule() {
  if (isAdminSession()) {
    return resolveMock(getDataset().schedule)
  }

  const visibleSubjectIds = getVisibleSubjectIdsForStudent(getActiveStudentId())
  return resolveMock(getDataset().schedule.filter((item) => visibleSubjectIds.has(item.subjectId)))
}

export function getAssignments() {
  const dataset = getDataset()
  const studentId = getActiveStudentId()
  const visibleSubjectIds = getVisibleSubjectIdsForStudent(studentId)

  return resolveMock(
    dataset.assignments
      .filter((assignment) => visibleSubjectIds.has(assignment.subjectId))
      .map((assignment) => resolveAssignmentForStudent(assignment, studentId)),
  )
}

export function getAttendance() {
  const studentId = getActiveStudentId()
  return resolveMock(buildAttendanceForStudent(studentId))
}

export function getMessages() {
  return resolveMock(getDataset().messages)
}

export function getFiles() {
  if (isAdminSession()) {
    return resolveMock(getDataset().files)
  }

  const visibleSubjectNames = getVisibleSubjectNamesForStudent(getActiveStudentId())
  return resolveMock(getDataset().files.filter((item) => visibleSubjectNames.has(item.subjectName)))
}

export function getExams() {
  if (isAdminSession()) {
    return resolveMock(getDataset().exams)
  }

  const visibleSubjectNames = getVisibleSubjectNamesForStudent(getActiveStudentId())
  return resolveMock(getDataset().exams.filter((item) => visibleSubjectNames.has(item.subjectName)))
}

export function getAnnouncements() {
  return resolveMock(getDataset().announcements)
}

export function getNews() {
  return resolveMock(getDataset().news)
}

export async function addScheduleItem(input: CreateScheduleInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    const subject = dataset.subjects.find((item) => item.id === input.subjectId)

    if (!subject) {
      throw new Error('Subject not found for schedule entry.')
    }

    dataset.schedule.unshift({
      id: buildId('schedule'),
      subjectId: subject.id,
      subjectName: subject.name,
      day: input.day,
      startTime: input.startTime,
      endTime: input.endTime,
      classroom: input.classroom,
      teacherName: input.teacherName,
      mode: input.mode,
      sessionType: input.sessionType,
    })

    return dataset
  })

  return resolveMock(updatedDataset.schedule)
}

export async function addGrade(input: CreateGradeInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    const student = dataset.students.find((item) => item.id === input.studentId)
    const subject = dataset.subjects.find((item) => item.id === input.subjectId)

    if (!student) {
      throw new Error('Student not found for grade entry.')
    }

    if (!subject) {
      throw new Error('Subject not found for grade entry.')
    }

    validateScore(input.coursework, 'Coursework')
    validateScore(input.midterm, 'Midterm')
    validateScore(input.final, 'Final')

    const total = calculateTotalGrade(input.coursework, input.midterm, input.final)
    const existingGrade = dataset.grades.find(
      (item) => item.studentId === student.id && item.subjectId === subject.id,
    )

    if (existingGrade) {
      existingGrade.coursework = input.coursework
      existingGrade.midterm = input.midterm
      existingGrade.final = input.final
      existingGrade.total = total
      existingGrade.letter = calculateLetterGrade(total)
    } else {
      dataset.grades.unshift({
        id: buildId('grade'),
        studentId: student.id,
        subjectId: subject.id,
        coursework: input.coursework,
        midterm: input.midterm,
        final: input.final,
        total,
        letter: calculateLetterGrade(total),
      })
    }

    if (!student.subjectIds.includes(subject.id)) {
      student.subjectIds.push(subject.id)
    }

    return dataset
  })

  return resolveMock(updatedDataset.grades)
}

export async function addAssignment(input: CreateAssignmentInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    const subject = dataset.subjects.find((item) => item.id === input.subjectId)

    if (!subject) {
      throw new Error('Subject not found for assignment entry.')
    }

    validateRequiredText(input.title, 'Assignment title')
    validateRequiredText(input.description, 'Assignment description')
    validateRequiredText(input.teacherName, 'Teacher name')
    validateCurrentOrFutureDateTime(input.deadline, 'Assignment deadline')

    if (input.status === 'late') {
      throw new Error('A new assignment cannot be published with late status.')
    }

    validateScore(input.maxScore, 'Maximum score', 1, 100)

    dataset.assignments.unshift({
      id: buildId('assignment'),
      subjectId: subject.id,
      subjectName: subject.name,
      title: input.title,
      description: input.description,
      teacherName: input.teacherName,
      deadline: input.deadline,
      maxScore: input.maxScore,
      status: input.status,
      attachments: input.attachments,
      submissions: [],
    })

    return dataset
  })

  return resolveMock(updatedDataset.assignments)
}

export async function reviewAssignment(input: ReviewAssignmentInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    const assignment = dataset.assignments.find((item) => item.id === input.assignmentId)
    const student = dataset.students.find((item) => item.id === input.studentId)

    if (!assignment) {
      throw new Error('Assignment not found for review.')
    }

    if (!student) {
      throw new Error('Student not found for assignment review.')
    }

    validateScore(input.awardedScore, 'Awarded score', 0, assignment.maxScore)
    const submission = assignment.submissions?.find((item) => item.studentId === student.id)

    if (!submission) {
      throw new Error('This student has not submitted the assignment yet.')
    }

    submission.awardedScore = Math.round(input.awardedScore)
    submission.reviewNote = input.reviewNote.trim()
    submission.reviewedAt = new Date().toISOString()

    return dataset
  })

  return resolveMock(updatedDataset.assignments)
}

export async function submitAssignment(input: SubmitAssignmentInput) {
  const activeStudentId = getActiveStudentId()
  const updatedDataset = updatePortalDataset((dataset) => {
    const assignment = dataset.assignments.find((item) => item.id === input.assignmentId)
    const studentId = getSession()?.user.studentRecordId ?? dataset.student.id

    if (!assignment) {
      throw new Error('Assignment not found for submission.')
    }

    if (getAssignmentSubmission(assignment, studentId)) {
      throw new Error('This assignment has already been submitted.')
    }

    if (input.files.length === 0) {
      throw new Error('Attach at least one file before submitting.')
    }

    assignment.submissions ??= []
    assignment.submissions.push({
      studentId,
      submittedAt: new Date().toISOString(),
      comment: input.comment.trim() || undefined,
      files: input.files,
    })

    return dataset
  })

  const visibleSubjectIds = getVisibleSubjectIdsForStudent(activeStudentId)

  return resolveMock(
    updatedDataset.assignments
      .filter((assignment) => visibleSubjectIds.has(assignment.subjectId))
      .map((assignment) => resolveAssignmentForStudent(assignment, activeStudentId)),
  )
}

export async function addExam(input: CreateExamInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    validateRequiredText(input.subjectName, 'Subject name')
    validateRequiredText(input.classroom, 'Classroom')
    validateRequiredText(input.teacherName, 'Teacher name')
    validateCurrentOrFutureDateTime(`${input.date}T${input.time}`, 'Exam date and time')

    dataset.exams.unshift({
      id: buildId('exam'),
      subjectName: input.subjectName,
      date: input.date,
      time: input.time,
      classroom: input.classroom,
      teacherName: input.teacherName,
      status: input.status,
      result: input.result,
      notes: input.notes,
    })

    return dataset
  })

  return resolveMock(updatedDataset.exams)
}

export async function addStudent(input: CreateStudentInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    validateRequiredText(input.fullName, 'Student name')
    validateRequiredText(input.group, 'Group')
    validateRequiredText(input.department, 'Department')
    validateRequiredText(input.studentId, 'Student ID')
    validateRequiredText(input.mentor, 'Mentor')
    validateRequiredText(input.campus, 'Campus')
    validateRequiredText(input.contact.email, 'Email')
    validateRequiredText(input.contact.phone, 'Phone')

    if (dataset.students.some((student) => student.studentId === input.studentId.trim())) {
      throw new Error('A student with this ID number already exists.')
    }

    dataset.students.unshift({
      id: buildId('student'),
      fullName: input.fullName.trim(),
      group: input.group.trim(),
      department: input.department.trim(),
      year: Math.max(1, Math.round(input.year)),
      studentId: input.studentId.trim(),
      subjectIds: [],
      avatarUrl: input.avatarUrl?.trim() || dataset.student.avatarUrl,
      mentor: input.mentor.trim(),
      campus: input.campus.trim(),
      contact: {
        email: input.contact.email.trim(),
        phone: input.contact.phone.trim(),
        address: input.contact.address.trim(),
        emergencyContact: input.contact.emergencyContact.trim(),
      },
    })

    return dataset
  })

  return resolveMock(updatedDataset.students)
}

export async function updateStudentAvatar(input: UpdateStudentAvatarInput) {
  validateRequiredText(input.avatarUrl, 'Avatar')
  const activeStudentId = getSession()?.user.studentRecordId ?? getDataset().student.id

  const candidateUrls = [input.avatarUrl.trim()]

  try {
    const reducedAvatarUrl = await reduceAvatarForStorage(input.avatarUrl.trim())

    if (reducedAvatarUrl !== input.avatarUrl.trim()) {
      candidateUrls.push(reducedAvatarUrl)
    }
  } catch {
    // Keep the original candidate and fall back to the user-facing storage error below if needed.
  }

  let lastStorageError: Error | undefined

  for (const avatarUrl of candidateUrls) {
    try {
      const updatedDataset = updatePortalDataset((dataset) => {
        const matchingStudent = dataset.students.find((student) => student.id === activeStudentId)

        if (!matchingStudent) {
          throw new Error('Student profile not found.')
        }

        matchingStudent.avatarUrl = avatarUrl

        if (dataset.student.id === matchingStudent.id) {
          dataset.student.avatarUrl = avatarUrl
        }

        return dataset
      })

      const activeStudent =
        updatedDataset.students.find((student) => student.id === activeStudentId) ?? updatedDataset.student

      return resolveMock(activeStudent)
    } catch (error) {
      if (error instanceof Error && error.message === AVATAR_STORAGE_ERROR) {
        lastStorageError = error
        continue
      }

      throw error
    }
  }

  throw lastStorageError ?? new Error(AVATAR_STORAGE_ERROR)
}

export async function updateAttendance(input: UpdateAttendanceInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    const student = dataset.students.find((item) => item.id === input.studentId)
    const subject = dataset.subjects.find((item) => item.id === input.subjectId)

    if (!student) {
      throw new Error('Student not found for attendance entry.')
    }

    if (!subject) {
      throw new Error('Subject not found for attendance entry.')
    }

    validateScore(input.attended, 'Attended classes', 0, 999)
    validateScore(input.missed, 'Missed classes', 0, 999)
    validateScore(input.late, 'Late classes', 0, 999)

    if (!student.subjectIds.includes(subject.id)) {
      student.subjectIds.push(subject.id)
    }

    dataset.attendanceByStudent[input.studentId] ??= buildAttendanceFromDataset(
      dataset,
      input.studentId,
    )

    const studentAttendance = dataset.attendanceByStudent[input.studentId]
    let record = studentAttendance.records.find((item) => item.subjectId === input.subjectId)

    if (!record) {
      record = {
        subjectId: subject.id,
        subjectName: subject.name,
        attended: 0,
        missed: 0,
        late: 0,
        total: 0,
      }
      studentAttendance.records.push(record)
    }

    record.attended = Math.round(input.attended)
    record.missed = Math.round(input.missed)
    record.late = Math.round(input.late)
    record.total = record.attended + record.missed + record.late

    const summary = calculateAttendanceSummary(studentAttendance.records)
    studentAttendance.attended = summary.attended
    studentAttendance.missed = summary.missed
    studentAttendance.late = summary.late
    studentAttendance.total = summary.total
    studentAttendance.percentage = summary.percentage

    if (dataset.student.id === input.studentId) {
      dataset.attendance = studentAttendance
    }

    return dataset
  })

  return resolveMock(updatedDataset.attendanceByStudent[input.studentId])
}

export async function addFile(input: CreateFileInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    const subject = dataset.subjects.find((item) => item.id === input.subjectId)

    if (!subject) {
      throw new Error('Subject not found for material entry.')
    }

    validateRequiredText(input.title, 'Material title')
    validateRequiredText(input.size, 'File size')
    validateRequiredText(input.type, 'File type')
    validateRequiredText(input.url, 'File URL')

    const fileRecord: FileItem = {
      id: buildId('file'),
      title: input.title.trim(),
      subjectName: subject.name,
      category: input.category,
      size: input.size.trim(),
      type: input.type.trim(),
      updatedAt: new Date().toISOString(),
      url: input.url.trim(),
    }

    dataset.files.unshift(fileRecord)

    return dataset
  })

  return resolveMock(updatedDataset.files)
}

export async function addAnnouncement(input: CreateAnnouncementInput) {
  const updatedDataset = updatePortalDataset((dataset) => {
    dataset.announcements.unshift({
      id: buildId('announcement'),
      title: input.title,
      body: input.body,
      author: input.author,
      priority: input.priority,
      audience: input.audience,
      postedAt: new Date().toISOString(),
    })

    return dataset
  })

  return resolveMock(updatedDataset.announcements)
}

export async function resetPortalData() {
  return resolveMock(resetStoredPortalDataset())
}
