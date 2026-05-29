import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  DatabaseZap,
  FilePlus2,
  GraduationCap,
  Megaphone,
  RefreshCcw,
  ShieldUser,
  UserPlus,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { useAuth } from '@/hooks/useAuth'
import { portalQueryKeys } from '@/services/queryKeys'
import {
  addAnnouncement,
  addAssignment,
  addExam,
  addFile,
  addGrade,
  addScheduleItem,
  addStudent,
  resetPortalData,
  reviewAssignment,
  resolveAssignmentForStudent,
  updateAttendance,
} from '@/services/portalService'
import {
  useAnnouncementsQuery,
  useAttendanceQuery,
  useExamsQuery,
  useFilesQuery,
  usePortalDatasetQuery,
  useScheduleQuery,
  useStudentProfileQuery,
  useStudentsQuery,
  useSubjectsQuery,
} from '@/services/usePortalQueries'
import type {
  Assignment,
  FileCategory,
  PriorityLevel,
  ScheduleItem,
  Weekday,
} from '@/types/portal'
import { formatDate, formatDateTime } from '@/utils/format'
import {
  formatAssignmentStatus,
  formatExamStatus,
  formatFileCategory,
  formatPriority,
  getAssignmentVariant,
  getExamVariant,
  getFileVariant,
  getPriorityVariant,
} from '@/utils/badges'

const days: Weekday[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

type AdminSection =
  | 'students'
  | 'attendance'
  | 'grades'
  | 'assignments'
  | 'materials'
  | 'schedule'
  | 'exams'
  | 'announcements'

const sectionLabels: Record<AdminSection, string> = {
  students: 'Students',
  attendance: 'Attendance',
  grades: 'Grades',
  assignments: 'Assignments',
  materials: 'Materials',
  schedule: 'Schedule',
  exams: 'Exams',
  announcements: 'Announcements',
}

const adminSections = Object.keys(sectionLabels) as AdminSection[]

function AdminSkeleton() {
  return (
    <>
      <div className="stats-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="skeleton--card" />
        ))}
      </div>
      <div className="content-grid content-grid--two">
        <Skeleton className="skeleton--panel" />
        <Skeleton className="skeleton--panel" />
      </div>
    </>
  )
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function formatDateInputValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDateTimeInputValue(date: Date) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${formatDateInputValue(date)}T${hours}:${minutes}`
}

interface ReviewSubmissionTarget {
  id: string
  studentId: string
  studentName: string
  studentGroup: string
  assignmentId: string
  assignmentTitle: string
  subjectName: string
  submittedAt: string
  submittedFiles: NonNullable<Assignment['submittedFiles']>
  submissionComment?: string
  status: Assignment['status']
  awardedScore?: number
  reviewNote?: string
  maxScore: number
}

function buildReviewSubmissionId(assignmentId: string, studentId: string) {
  return `${assignmentId}:${studentId}`
}

export default function AdminPage() {
  const { session } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { section } = useParams()
  const now = new Date()
  const minimumAssignmentDeadline = formatDateTimeInputValue(now)
  const minimumExamDate = formatDateInputValue(now)

  const studentQuery = useStudentProfileQuery()
  const datasetQuery = usePortalDatasetQuery()
  const studentsQuery = useStudentsQuery()
  const subjectsQuery = useSubjectsQuery()
  const scheduleQuery = useScheduleQuery()
  const attendanceQuery = useAttendanceQuery()
  const filesQuery = useFilesQuery()
  const examsQuery = useExamsQuery()
  const announcementsQuery = useAnnouncementsQuery()

  const [feedbackMessage, setFeedbackMessage] = useState('')
  const activeSection: AdminSection =
    section && adminSections.includes(section as AdminSection)
      ? (section as AdminSection)
      : 'students'

  const [studentForm, setStudentForm] = useState({
    fullName: '',
    group: '',
    department: 'Secondary School',
    year: 10,
    studentId: '',
    mentor: '',
    campus: 'Morning shift',
    email: '',
    phone: '',
    address: '',
    emergencyContact: '',
  })
  const [attendanceForm, setAttendanceForm] = useState({
    studentId: '',
    subjectId: '',
    attended: 0,
    missed: 0,
    late: 0,
  })
  const [scheduleForm, setScheduleForm] = useState<{
    day: Weekday
    subjectId: string
    startTime: string
    endTime: string
    classroom: string
    teacherName: string
    mode: ScheduleItem['mode']
    sessionType: ScheduleItem['sessionType']
  }>({
    day: 'Monday',
    subjectId: '',
    startTime: '09:00',
    endTime: '09:45',
    classroom: '',
    teacherName: '',
    mode: 'offline',
    sessionType: 'Lecture',
  })
  const [gradeForm, setGradeForm] = useState({
    studentId: '',
    subjectId: '',
    coursework: 90,
    midterm: 88,
    final: 91,
  })
  const [assignmentForm, setAssignmentForm] = useState({
    subjectId: '',
    title: '',
    description: '',
    teacherName: '',
    deadline: '',
    maxScore: 100,
    attachments: '',
  })
  const [reviewForm, setReviewForm] = useState({
    studentId: '',
    assignmentId: '',
    awardedScore: 0,
    reviewNote: '',
  })
  const [selectedSubmissionId, setSelectedSubmissionId] = useState('')
  const [fileForm, setFileForm] = useState<{
    subjectId: string
    title: string
    category: FileCategory
    size: string
    type: string
    url: string
  }>({
    subjectId: '',
    title: '',
    category: 'lecture',
    size: '',
    type: 'PDF',
    url: '#',
  })
  const [examForm, setExamForm] = useState<{
    subjectName: string
    date: string
    time: string
    classroom: string
    teacherName: string
    status: 'scheduled' | 'completed' | 'published'
    result: string
    notes: string
  }>({
    subjectName: '',
    date: '',
    time: '09:00',
    classroom: '',
    teacherName: '',
    status: 'scheduled',
    result: '',
    notes: '',
  })
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    body: '',
    author: 'School Office',
    priority: 'medium' as PriorityLevel,
    audience: '',
  })
  const minimumExamTime =
    examForm.date === minimumExamDate ? minimumAssignmentDeadline.slice(11) : undefined

  const subjectOptions = subjectsQuery.data ?? []
  const allGrades = datasetQuery.data?.grades ?? []
  const allAssignments = datasetQuery.data?.assignments ?? []
  const attendanceByStudent = datasetQuery.data?.attendanceByStudent ?? {}
  const selectedGradeRows = useMemo(
    () => allGrades.filter((grade) => grade.studentId === gradeForm.studentId),
    [allGrades, gradeForm.studentId],
  )

  const selectedAttendanceStudent =
    (studentsQuery.data ?? []).find((student) => student.id === attendanceForm.studentId) ??
    studentsQuery.data?.[0]

  const attendanceSubjectOptions = useMemo(
    () =>
      selectedAttendanceStudent
        ? subjectOptions.filter((subject) => selectedAttendanceStudent.subjectIds.includes(subject.id))
        : [],
    [selectedAttendanceStudent, subjectOptions],
  )

  const selectedStudentAttendance = selectedAttendanceStudent
    ? attendanceByStudent[selectedAttendanceStudent.id]
    : undefined

  const attendanceRecords = useMemo(
    () =>
      attendanceSubjectOptions.map((subject) => {
        const record = selectedStudentAttendance?.records.find((item) => item.subjectId === subject.id)

        return (
          record ?? {
            subjectId: subject.id,
            subjectName: subject.name,
            attended: 0,
            missed: 0,
            late: 0,
            total: 0,
          }
        )
      }),
    [attendanceSubjectOptions, selectedStudentAttendance],
  )

  const selectedAttendanceRecord = useMemo(
    () =>
      attendanceRecords.find(
        (record) => record.subjectId === (attendanceForm.subjectId || attendanceRecords[0]?.subjectId),
      ) ?? attendanceRecords[0],
    [attendanceForm.subjectId, attendanceRecords],
  )

  const reviewTargets = useMemo<ReviewSubmissionTarget[]>(
    () =>
      allAssignments
        .flatMap((assignment) =>
          (assignment.submissions ?? []).map((submission) => {
            const assignmentView = resolveAssignmentForStudent(assignment, submission.studentId)
            const student = (studentsQuery.data ?? []).find((item) => item.id === submission.studentId)

            return {
              id: buildReviewSubmissionId(assignment.id, submission.studentId),
              studentId: submission.studentId,
              studentName: student?.fullName ?? 'Unknown student',
              studentGroup: student?.group ?? 'Unassigned group',
              assignmentId: assignment.id,
              assignmentTitle: assignment.title,
              subjectName: assignment.subjectName,
              submittedAt: submission.submittedAt,
              submittedFiles: assignmentView.submittedFiles ?? [],
              submissionComment: assignmentView.submissionComment,
              status: assignmentView.status,
              awardedScore: assignmentView.awardedScore,
              reviewNote: assignmentView.reviewNote,
              maxScore: assignment.maxScore,
            }
          }),
        )
        .sort(
          (left, right) =>
            new Date(right.submittedAt).getTime() - new Date(left.submittedAt).getTime(),
        ),
    [allAssignments, studentsQuery.data],
  )

  const selectedReviewTarget = useMemo(
    () => reviewTargets.find((target) => target.id === selectedSubmissionId) ?? reviewTargets[0],
    [reviewTargets, selectedSubmissionId],
  )

  useEffect(() => {
    if (!scheduleForm.subjectId && subjectOptions[0]) {
      setScheduleForm((current) => ({ ...current, subjectId: subjectOptions[0].id }))
    }
  }, [scheduleForm.subjectId, subjectOptions])

  useEffect(() => {
    if (!assignmentForm.subjectId && subjectOptions[0]) {
      setAssignmentForm((current) => ({ ...current, subjectId: subjectOptions[0].id }))
    }
  }, [assignmentForm.subjectId, subjectOptions])

  useEffect(() => {
    if (!fileForm.subjectId && subjectOptions[0]) {
      setFileForm((current) => ({ ...current, subjectId: subjectOptions[0].id }))
    }
  }, [fileForm.subjectId, subjectOptions])

  useEffect(() => {
    if (!gradeForm.studentId && studentsQuery.data?.[0]) {
      setGradeForm((current) => ({ ...current, studentId: studentsQuery.data[0].id }))
    }
  }, [gradeForm.studentId, studentsQuery.data])

  useEffect(() => {
    if (!gradeForm.subjectId && subjectOptions[0]) {
      setGradeForm((current) => ({ ...current, subjectId: subjectOptions[0].id }))
    }
  }, [gradeForm.subjectId, subjectOptions])

  useEffect(() => {
    if (!attendanceForm.studentId && studentsQuery.data?.[0]) {
      setAttendanceForm((current) => ({
        ...current,
        studentId: studentsQuery.data[0].id,
      }))
    }
  }, [attendanceForm.studentId, studentsQuery.data])

  useEffect(() => {
    if (!selectedAttendanceStudent) {
      return
    }

    const currentSubjectIsValid = attendanceRecords.some(
      (record) => record.subjectId === attendanceForm.subjectId,
    )
    const nextRecord = attendanceRecords[0]

    if (currentSubjectIsValid || !nextRecord) {
      return
    }

    setAttendanceForm((current) => ({
      ...current,
      subjectId: nextRecord.subjectId,
      attended: nextRecord.attended,
      missed: nextRecord.missed,
      late: nextRecord.late,
    }))
  }, [attendanceForm.subjectId, attendanceRecords, selectedAttendanceStudent])

  useEffect(() => {
    if (!attendanceForm.subjectId && attendanceRecords[0]) {
      setAttendanceForm({
        studentId: selectedAttendanceStudent?.id ?? attendanceForm.studentId,
        subjectId: attendanceRecords[0].subjectId,
        attended: attendanceRecords[0].attended,
        missed: attendanceRecords[0].missed,
        late: attendanceRecords[0].late,
      })
    }
  }, [attendanceForm.studentId, attendanceForm.subjectId, attendanceRecords, selectedAttendanceStudent])

  useEffect(() => {
    if (!selectedAttendanceRecord) {
      return
    }

    setAttendanceForm((current) => {
      if (current.subjectId === selectedAttendanceRecord.subjectId) {
        return {
          ...current,
          attended: selectedAttendanceRecord.attended,
          missed: selectedAttendanceRecord.missed,
          late: selectedAttendanceRecord.late,
        }
      }

      return current
    })
  }, [selectedAttendanceRecord])

  useEffect(() => {
    const selectedGrade = allGrades.find(
      (grade) =>
        grade.studentId === gradeForm.studentId && grade.subjectId === gradeForm.subjectId,
    )

    if (selectedGrade) {
      setGradeForm((current) => ({
        ...current,
        coursework: selectedGrade.coursework,
        midterm: selectedGrade.midterm,
        final: selectedGrade.final,
      }))
      return
    }

    setGradeForm((current) => ({
      ...current,
      coursework: 90,
      midterm: 88,
      final: 91,
    }))
  }, [allGrades, gradeForm.studentId, gradeForm.subjectId])

  useEffect(() => {
    if (!reviewTargets.length) {
      if (selectedSubmissionId) {
        setSelectedSubmissionId('')
      }
      return
    }

    if (selectedReviewTarget && selectedSubmissionId === selectedReviewTarget.id) {
      return
    }

    setSelectedSubmissionId(reviewTargets[0].id)
  }, [reviewTargets, selectedReviewTarget, selectedSubmissionId])

  useEffect(() => {
    if (!selectedReviewTarget) {
      return
    }

    setReviewForm((current) => {
      if (
        current.studentId === selectedReviewTarget.studentId &&
        current.assignmentId === selectedReviewTarget.assignmentId &&
        current.awardedScore ===
          (selectedReviewTarget.awardedScore ?? selectedReviewTarget.maxScore) &&
        current.reviewNote === (selectedReviewTarget.reviewNote ?? '')
      ) {
        return current
      }

      return {
        studentId: selectedReviewTarget.studentId,
        assignmentId: selectedReviewTarget.assignmentId,
        awardedScore: selectedReviewTarget.awardedScore ?? selectedReviewTarget.maxScore,
        reviewNote: selectedReviewTarget.reviewNote ?? '',
      }
    })
  }, [selectedReviewTarget])

  async function invalidateAdminQueries() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.dataset }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.student }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.students }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.subjects }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.schedule }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.grades }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.assignments }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.attendance }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.files }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.exams }),
      queryClient.invalidateQueries({ queryKey: portalQueryKeys.announcements }),
    ])
  }

  const mutationHandlers = {
    onError: (error: unknown) => {
      setFeedbackMessage(getErrorMessage(error, 'The operation failed.'))
    },
  }

  const studentMutation = useMutation({
    mutationFn: addStudent,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Student added to the roster.')
      setStudentForm({
        fullName: '',
        group: '',
        department: 'Secondary School',
        year: 10,
        studentId: '',
        mentor: '',
        campus: 'Morning shift',
        email: '',
        phone: '',
        address: '',
        emergencyContact: '',
      })
    },
    ...mutationHandlers,
  })

  const attendanceMutation = useMutation({
    mutationFn: updateAttendance,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Attendance updated.')
    },
    ...mutationHandlers,
  })

  const scheduleMutation = useMutation({
    mutationFn: addScheduleItem,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Schedule entry added.')
      setScheduleForm((current) => ({
        ...current,
        classroom: '',
        teacherName: '',
      }))
    },
    ...mutationHandlers,
  })

  const gradeMutation = useMutation({
    mutationFn: addGrade,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Grade saved.')
    },
    ...mutationHandlers,
  })

  const assignmentMutation = useMutation({
    mutationFn: addAssignment,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Assignment published.')
      setAssignmentForm((current) => ({
        ...current,
        title: '',
        description: '',
        teacherName: '',
        deadline: '',
        maxScore: 100,
        attachments: '',
      }))
    },
    ...mutationHandlers,
  })

  const reviewMutation = useMutation({
    mutationFn: reviewAssignment,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Assignment grade saved.')
    },
    ...mutationHandlers,
  })

  const fileMutation = useMutation({
    mutationFn: addFile,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Material published.')
      setFileForm((current) => ({
        ...current,
        title: '',
        size: '',
        type: 'PDF',
        url: '#',
      }))
    },
    ...mutationHandlers,
  })

  const examMutation = useMutation({
    mutationFn: addExam,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Exam record added.')
      setExamForm({
        subjectName: '',
        date: '',
        time: '09:00',
        classroom: '',
        teacherName: '',
        status: 'scheduled',
        result: '',
        notes: '',
      })
    },
    ...mutationHandlers,
  })

  const announcementMutation = useMutation({
    mutationFn: addAnnouncement,
    onSuccess: async () => {
      await invalidateAdminQueries()
      setFeedbackMessage('Announcement posted.')
      setAnnouncementForm({
        title: '',
        body: '',
        author: 'School Office',
        priority: 'medium',
        audience: '',
      })
    },
    ...mutationHandlers,
  })

  const resetMutation = useMutation({
    mutationFn: resetPortalData,
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      setFeedbackMessage('Portal data reset to default mock records.')
    },
    ...mutationHandlers,
  })

  const isLoading =
    studentQuery.isPending ||
    datasetQuery.isPending ||
    studentsQuery.isPending ||
    subjectsQuery.isPending ||
    scheduleQuery.isPending ||
    attendanceQuery.isPending ||
    filesQuery.isPending ||
    examsQuery.isPending ||
    announcementsQuery.isPending

  const isError =
    studentQuery.isError ||
    datasetQuery.isError ||
    studentsQuery.isError ||
    subjectsQuery.isError ||
    scheduleQuery.isError ||
    attendanceQuery.isError ||
    filesQuery.isError ||
    examsQuery.isError ||
    announcementsQuery.isError

  if (isLoading) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Administration"
          title="Admin panel"
          description="Manage roster, attendance, materials, and academic records."
        />
        <AdminSkeleton />
      </div>
    )
  }

  if (isError || !studentQuery.data || !studentsQuery.data) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Administration"
          title="Admin panel"
          description="Manage roster, attendance, materials, and academic records."
        />
        <ErrorState
          title="Unable to load admin workspace"
          description="The portal data could not be loaded."
          onAction={() => {
            void Promise.all([
              studentQuery.refetch(),
              datasetQuery.refetch(),
              studentsQuery.refetch(),
              subjectsQuery.refetch(),
              scheduleQuery.refetch(),
              attendanceQuery.refetch(),
              filesQuery.refetch(),
              examsQuery.refetch(),
              announcementsQuery.refetch(),
            ])
          }}
        />
      </div>
    )
  }

  const currentStudent = studentQuery.data
  const roster = studentsQuery.data
  const currentSectionTitle = sectionLabels[activeSection]
  const totalRecords =
    roster.length +
    (scheduleQuery.data?.length ?? 0) +
    allGrades.length +
    allAssignments.length +
    (filesQuery.data?.length ?? 0) +
    (examsQuery.data?.length ?? 0) +
    (announcementsQuery.data?.length ?? 0)

  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration"
        title="Admin panel"
        description="Admin-only workspace for mock portal data. These forms mirror backend-ready service actions."
        actions={
          <button
            type="button"
            className="button button--ghost"
            onClick={() => resetMutation.mutate()}
          >
            <RefreshCcw size={16} />
            Reset demo data
          </button>
        }
      />

      <div className="stats-grid">
        <MetricCard
          label="Signed-in admin"
          value={session?.user.fullName ?? 'Administrator'}
          helper={session?.user.username ?? 'admin'}
          icon={ShieldUser}
        />
        <MetricCard
          label="Current portal student"
          value={currentStudent.fullName}
          helper={`${currentStudent.group} • ${currentStudent.studentId}`}
          icon={GraduationCap}
        />
        <MetricCard
          label="Roster size"
          value={String(roster.length)}
          helper="Students in the mock dataset"
          icon={UserPlus}
        />
        <MetricCard
          label="Mutable records"
          value={String(totalRecords)}
          helper={currentSectionTitle}
          icon={DatabaseZap}
        />
      </div>

      <Card
        title="Admin tools"
        description="Choose a data area and work directly against the mock service layer."
      >
        <div className="admin-tabs">
          {adminSections.map((section) => (
            <button
              key={section}
              type="button"
              className={[
                'filter-chip',
                activeSection === section ? 'filter-chip--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                navigate(`/admin/${section}`)
                setFeedbackMessage('')
              }}
            >
              {sectionLabels[section]}
            </button>
          ))}
        </div>
        {feedbackMessage ? <p className="inline-note">{feedbackMessage}</p> : null}
      </Card>

      {activeSection === 'students' ? (
        <div className="content-grid content-grid--two">
          <Card title="Add student" description="Create a new student record in the mock roster">
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                studentMutation.mutate({
                  fullName: studentForm.fullName,
                  group: studentForm.group,
                  department: studentForm.department,
                  year: studentForm.year,
                  studentId: studentForm.studentId,
                  mentor: studentForm.mentor,
                  campus: studentForm.campus,
                  contact: {
                    email: studentForm.email,
                    phone: studentForm.phone,
                    address: studentForm.address,
                    emergencyContact: studentForm.emergencyContact,
                  },
                })
              }}
            >
              <div className="form-grid">
                <label className="form-field">
                  <span>Full name</span>
                  <input
                    value={studentForm.fullName}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, fullName: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Student ID</span>
                  <input
                    value={studentForm.studentId}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, studentId: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Group / class</span>
                  <input
                    value={studentForm.group}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, group: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Year</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={studentForm.year}
                    onChange={(event) =>
                      setStudentForm((current) => ({
                        ...current,
                        year: Number(event.target.value),
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Department</span>
                  <input
                    value={studentForm.department}
                    onChange={(event) =>
                      setStudentForm((current) => ({
                        ...current,
                        department: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Campus / shift</span>
                  <input
                    value={studentForm.campus}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, campus: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Mentor</span>
                  <input
                    value={studentForm.mentor}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, mentor: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Email</span>
                  <input
                    type="email"
                    value={studentForm.email}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, email: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Phone</span>
                  <input
                    value={studentForm.phone}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, phone: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Emergency contact</span>
                  <input
                    value={studentForm.emergencyContact}
                    onChange={(event) =>
                      setStudentForm((current) => ({
                        ...current,
                        emergencyContact: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-field form-field--full">
                  <span>Address</span>
                  <textarea
                    rows={3}
                    value={studentForm.address}
                    onChange={(event) =>
                      setStudentForm((current) => ({ ...current, address: event.target.value }))
                    }
                  />
                </label>
              </div>
              <button type="submit" className="button" disabled={studentMutation.isPending}>
                Add student
              </button>
            </form>
          </Card>

          <Card title="Student roster" description="Students available in the mock admin dataset">
            <div className="table-wrapper">
              <table className="data-table data-table--compact">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Group</th>
                    <th>ID</th>
                    <th>Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {studentsQuery.data.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="table-primary">
                          <strong>{student.fullName}</strong>
                          <span>
                            {student.id === currentStudent.id ? 'Active portal profile' : student.department}
                          </span>
                        </div>
                      </td>
                      <td>{student.group}</td>
                      <td>{student.studentId}</td>
                      <td>{student.contact.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : null}

      {activeSection === 'attendance' ? (
        <div className="content-grid content-grid--two">
          <Card title="Set attendance" description="Adjust attended, missed, and late counts by subject">
            {selectedAttendanceRecord ? (
              <form
                className="form-stack"
                onSubmit={(event) => {
                  event.preventDefault()
                  attendanceMutation.mutate({
                    studentId: attendanceForm.studentId,
                    subjectId: attendanceForm.subjectId,
                    attended: attendanceForm.attended,
                    missed: attendanceForm.missed,
                    late: attendanceForm.late,
                  })
                }}
              >
                <div className="form-grid">
                  <label className="form-field">
                    <span>Student</span>
                    <select
                      value={attendanceForm.studentId}
                      onChange={(event) => {
                        const nextStudent = roster.find((student) => student.id === event.target.value)
                        const nextSubject = subjectOptions.find((subject) =>
                          nextStudent?.subjectIds.includes(subject.id),
                        )

                        setAttendanceForm({
                          studentId: event.target.value,
                          subjectId: nextSubject?.id ?? '',
                          attended: 0,
                          missed: 0,
                          late: 0,
                        })
                      }}
                    >
                      {roster.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.fullName} - {student.studentId}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="form-field">
                    <span>Subject</span>
                    <select
                      value={attendanceForm.subjectId}
                      onChange={(event) => {
                        const nextRecord = attendanceRecords.find(
                          (record) => record.subjectId === event.target.value,
                        )
                        setAttendanceForm({
                          studentId: attendanceForm.studentId,
                          subjectId: event.target.value,
                          attended: nextRecord?.attended ?? 0,
                          missed: nextRecord?.missed ?? 0,
                          late: nextRecord?.late ?? 0,
                        })
                      }}
                    >
                      {attendanceRecords.map((record) => (
                        <option key={record.subjectId} value={record.subjectId}>
                          {record.subjectName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="form-field">
                    <span>Attended</span>
                    <input
                      type="number"
                      min={0}
                      value={attendanceForm.attended}
                      onChange={(event) =>
                        setAttendanceForm((current) => ({
                          ...current,
                          attended: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                  <label className="form-field">
                    <span>Missed</span>
                    <input
                      type="number"
                      min={0}
                      value={attendanceForm.missed}
                      onChange={(event) =>
                        setAttendanceForm((current) => ({
                          ...current,
                          missed: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                  <label className="form-field">
                    <span>Late</span>
                    <input
                      type="number"
                      min={0}
                      value={attendanceForm.late}
                      onChange={(event) =>
                        setAttendanceForm((current) => ({
                          ...current,
                          late: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                </div>
                <p className="inline-note">
                  Total classes will be recalculated automatically for the selected subject and the overall percentage.
                </p>
                <button type="submit" className="button" disabled={attendanceMutation.isPending}>
                  Save attendance
                </button>
              </form>
            ) : (
              <EmptyState
                title="No attendance records"
                description="Attendance entries will appear once subjects are available."
              />
            )}
          </Card>

          <Card
            title="Attendance summary"
            description={
              selectedAttendanceStudent
                ? `${selectedAttendanceStudent.fullName} - ${(
                    selectedStudentAttendance?.percentage ?? 0
                  ).toFixed(1)}% overall`
                : 'Choose a student to inspect attendance.'
            }
          >
            {attendanceRecords.length > 0 ? (
              <div className="table-wrapper">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Attended</th>
                      <th>Missed</th>
                      <th>Late</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceRecords.map((record) => (
                      <tr key={record.subjectId}>
                        <td>{record.subjectName}</td>
                        <td>{record.attended}</td>
                        <td>{record.missed}</td>
                        <td>{record.late}</td>
                        <td>{record.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No subjects for this student"
                description="Add grades or attendance for a course before tracking this student here."
              />
            )}
          </Card>
        </div>
      ) : null}

      {activeSection === 'grades' ? (
        <div className="content-grid content-grid--two">
          <Card title="Set student grade" description="Choose a student and subject. Existing rows are updated instead of duplicated.">
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                gradeMutation.mutate(gradeForm)
              }}
            >
              <div className="form-grid">
                <label className="form-field">
                  <span>Student</span>
                  <select
                    value={gradeForm.studentId}
                    onChange={(event) =>
                      setGradeForm((current) => ({ ...current, studentId: event.target.value }))
                    }
                  >
                    {studentsQuery.data.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.fullName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Subject</span>
                  <select
                    value={gradeForm.subjectId}
                    onChange={(event) =>
                      setGradeForm((current) => ({ ...current, subjectId: event.target.value }))
                    }
                  >
                    {subjectOptions.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Coursework</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gradeForm.coursework}
                    onChange={(event) =>
                      setGradeForm((current) => ({
                        ...current,
                        coursework: Number(event.target.value),
                      }))
                    }
                  />
                </label>
                <label className="form-field">
                  <span>Midterm</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gradeForm.midterm}
                    onChange={(event) =>
                      setGradeForm((current) => ({
                        ...current,
                        midterm: Number(event.target.value),
                      }))
                    }
                  />
                </label>
                <label className="form-field">
                  <span>Final</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gradeForm.final}
                    onChange={(event) =>
                      setGradeForm((current) => ({
                        ...current,
                        final: Number(event.target.value),
                      }))
                    }
                  />
                </label>
              </div>
              <button type="submit" className="button" disabled={gradeMutation.isPending}>
                Save grade
              </button>
            </form>
          </Card>

          <Card title="Student grades" description="Grade rows for the selected student">
            {selectedGradeRows.length > 0 ? (
              <div className="table-wrapper">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Coursework</th>
                      <th>Midterm</th>
                      <th>Final</th>
                      <th>Total</th>
                      <th>Letter</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedGradeRows.map((grade) => {
                      const subject = subjectOptions.find((item) => item.id === grade.subjectId)
                      return (
                        <tr key={grade.id}>
                          <td>{subject?.name ?? grade.subjectId}</td>
                          <td>{grade.coursework}</td>
                          <td>{grade.midterm}</td>
                          <td>{grade.final}</td>
                          <td>{grade.total}</td>
                          <td>{grade.letter}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No grades for this student"
                description="Use the form to publish the first grade row."
              />
            )}
          </Card>
        </div>
      ) : null}

      {activeSection === 'assignments' ? (
        <div className="stack">
          <Card
            title="Review submissions"
            description="Select a real student submission, inspect the uploaded file list, and publish the grade."
          >
            {selectedReviewTarget ? (
              <form
                className="form-stack"
                onSubmit={(event) => {
                  event.preventDefault()
                  reviewMutation.mutate(reviewForm)
                }}
              >
                <div className="form-grid">
                  <label className="form-field form-field--full">
                    <span>Submitted work</span>
                    <select
                      value={selectedReviewTarget.id}
                      onChange={(event) => setSelectedSubmissionId(event.target.value)}
                    >
                      {reviewTargets.map((target) => (
                        <option key={target.id} value={target.id}>
                          {target.studentName} - {target.assignmentTitle} - {formatDateTime(target.submittedAt)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="form-field">
                    <span>Student</span>
                    <input
                      value={`${selectedReviewTarget.studentName} • ${selectedReviewTarget.studentGroup}`}
                      readOnly
                    />
                  </label>
                  <label className="form-field">
                    <span>Assignment</span>
                    <input
                      value={`${selectedReviewTarget.assignmentTitle} • ${selectedReviewTarget.subjectName}`}
                      readOnly
                    />
                  </label>
                  <label className="form-field">
                    <span>Submission status</span>
                    <input value={formatAssignmentStatus(selectedReviewTarget.status)} readOnly />
                  </label>
                  <label className="form-field">
                    <span>Submitted at</span>
                    <input value={formatDateTime(selectedReviewTarget.submittedAt)} readOnly />
                  </label>
                  <label className="form-field">
                    <span>Awarded score</span>
                    <input
                      type="number"
                      min={0}
                      max={selectedReviewTarget.maxScore}
                      value={reviewForm.awardedScore}
                      onChange={(event) =>
                        setReviewForm((current) => ({
                          ...current,
                          awardedScore: Number(event.target.value),
                        }))
                      }
                    />
                  </label>
                  <label className="form-field">
                    <span>Maximum score</span>
                    <input value={String(selectedReviewTarget.maxScore)} readOnly />
                  </label>
                  <label className="form-field form-field--full">
                    <span>Review note</span>
                    <textarea
                      rows={4}
                      value={reviewForm.reviewNote}
                      onChange={(event) =>
                        setReviewForm((current) => ({
                          ...current,
                          reviewNote: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="assignment-review">
                  <strong>Submitted files</strong>
                  <span>
                    {selectedReviewTarget.submittedFiles.length > 0
                      ? `${selectedReviewTarget.submittedFiles.length} file(s) attached`
                      : 'No files attached'}
                  </span>
                  {selectedReviewTarget.submissionComment ? (
                    <p>{selectedReviewTarget.submissionComment}</p>
                  ) : (
                    <p>No student comment was added.</p>
                  )}
                  {selectedReviewTarget.submittedFiles.length > 0 ? (
                    <ul className="selected-files">
                      {selectedReviewTarget.submittedFiles.map((file) => (
                        <li key={file.id}>
                          <div className="selected-files__meta">
                            <span>{file.name}</span>
                            <strong>{file.size}</strong>
                          </div>
                          {file.url ? (
                            <a
                              href={file.url}
                              download={file.name}
                              className="button button--ghost button--small"
                            >
                              Download {file.name}
                            </a>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <button type="submit" className="button" disabled={reviewMutation.isPending}>
                  Save review
                </button>
              </form>
            ) : (
              <EmptyState
                title="No submitted work available"
                description="Student uploads will appear here as soon as they are submitted."
              />
            )}
          </Card>

          <div className="content-grid content-grid--two">
          <Card title="Publish assignment" description="New assignments are created as active tasks, not late items">
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                assignmentMutation.mutate({
                  subjectId: assignmentForm.subjectId,
                  title: assignmentForm.title,
                  description: assignmentForm.description,
                  teacherName: assignmentForm.teacherName,
                  deadline: assignmentForm.deadline,
                  maxScore: assignmentForm.maxScore,
                  status: 'pending',
                  attachments: assignmentForm.attachments
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean),
                })
              }}
            >
              <div className="form-grid">
                <label className="form-field">
                  <span>Subject</span>
                  <select
                    value={assignmentForm.subjectId}
                    onChange={(event) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        subjectId: event.target.value,
                      }))
                    }
                  >
                    {subjectOptions.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Teacher</span>
                  <input
                    value={assignmentForm.teacherName}
                    onChange={(event) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        teacherName: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Deadline</span>
                  <input
                    type="datetime-local"
                    min={minimumAssignmentDeadline}
                    value={assignmentForm.deadline}
                    onChange={(event) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        deadline: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Maximum score</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={assignmentForm.maxScore}
                    onChange={(event) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        maxScore: Number(event.target.value),
                      }))
                    }
                  />
                </label>
                <label className="form-field form-field--full">
                  <span>Title</span>
                  <input
                    value={assignmentForm.title}
                    onChange={(event) =>
                      setAssignmentForm((current) => ({ ...current, title: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field form-field--full">
                  <span>Description</span>
                  <textarea
                    rows={4}
                    value={assignmentForm.description}
                    onChange={(event) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field form-field--full">
                  <span>Attachments</span>
                  <input
                    value={assignmentForm.attachments}
                    onChange={(event) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        attachments: event.target.value,
                      }))
                    }
                    placeholder="Worksheet.pdf, Rubric.docx"
                  />
                </label>
              </div>
              <button type="submit" className="button" disabled={assignmentMutation.isPending}>
                Publish assignment
              </button>
            </form>
          </Card>

          <div className="stack">
            <Card
              title="Submission queue"
              description="Newest student uploads that teachers can review."
            >
              {reviewTargets.length > 0 ? (
                <div className="table-wrapper">
                  <table className="data-table data-table--compact">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Assignment</th>
                        <th>Files</th>
                        <th>Submitted</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {reviewTargets.slice(0, 8).map((target) => (
                        <tr key={target.id}>
                          <td>
                            <div className="table-primary">
                              <strong>{target.studentName}</strong>
                              <span>{target.studentGroup}</span>
                            </div>
                          </td>
                          <td>
                            <div className="table-primary">
                              <strong>{target.assignmentTitle}</strong>
                              <span>{target.subjectName}</span>
                            </div>
                          </td>
                          <td>
                            {target.submittedFiles.length > 0
                              ? target.submittedFiles.map((file) => file.name).join(', ')
                              : 'No files'}
                          </td>
                          <td>{formatDateTime(target.submittedAt)}</td>
                          <td>
                            <Badge variant={getAssignmentVariant(target.status)}>
                              {formatAssignmentStatus(target.status)}
                            </Badge>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="button button--ghost"
                              onClick={() => setSelectedSubmissionId(target.id)}
                            >
                              Open review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="No submissions yet"
                  description="Published assignments are waiting for students to upload their work."
                />
              )}
            </Card>

            <Card title="Recent assignments" description="Latest tasks visible in the student portal">
              {allAssignments.length > 0 ? (
                <div className="table-wrapper">
                  <table className="data-table data-table--compact">
                    <thead>
                      <tr>
                        <th>Assignment</th>
                        <th>Submissions</th>
                        <th>Deadline</th>
                        <th>Latest upload</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allAssignments.slice(0, 6).map((assignment) => {
                        const latestSubmission = [...(assignment.submissions ?? [])].sort(
                          (left, right) =>
                            new Date(right.submittedAt).getTime() -
                            new Date(left.submittedAt).getTime(),
                        )[0]

                        return (
                          <tr key={assignment.id}>
                            <td>
                              <div className="table-primary">
                                <strong>{assignment.title}</strong>
                                <span>{assignment.subjectName}</span>
                              </div>
                            </td>
                            <td>
                              <Badge
                                variant={getAssignmentVariant(
                                  assignment.submissions?.length ? 'submitted' : 'pending',
                                )}
                              >
                                {String(assignment.submissions?.length ?? 0)}
                              </Badge>
                            </td>
                            <td>{formatDateTime(assignment.deadline)}</td>
                            <td>
                              {latestSubmission?.files?.[0]?.name
                                ? `${latestSubmission.files[0].name}${
                                    latestSubmission.files.length > 1
                                      ? ` +${latestSubmission.files.length - 1} more`
                                      : ''
                                  }`
                                : 'No upload yet'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="No assignments published"
                  description="Use the form to publish the first assignment."
                />
              )}
            </Card>
          </div>
        </div>
        </div>
      ) : null}

      {activeSection === 'materials' ? (
        <div className="content-grid content-grid--two">
          <Card title="Publish material" description="Add lecture notes, presentations, or worksheet files">
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                fileMutation.mutate(fileForm)
              }}
            >
              <div className="form-grid">
                <label className="form-field">
                  <span>Subject</span>
                  <select
                    value={fileForm.subjectId}
                    onChange={(event) =>
                      setFileForm((current) => ({ ...current, subjectId: event.target.value }))
                    }
                  >
                    {subjectOptions.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Category</span>
                  <select
                    value={fileForm.category}
                    onChange={(event) =>
                      setFileForm((current) => ({
                        ...current,
                        category: event.target.value as FileCategory,
                      }))
                    }
                  >
                    <option value="lecture">Lecture PDF</option>
                    <option value="presentation">Presentation</option>
                    <option value="practical">Practical work</option>
                    <option value="lab">Lab file</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Title</span>
                  <input
                    value={fileForm.title}
                    onChange={(event) =>
                      setFileForm((current) => ({ ...current, title: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>File type</span>
                  <input
                    value={fileForm.type}
                    onChange={(event) =>
                      setFileForm((current) => ({ ...current, type: event.target.value }))
                    }
                    placeholder="PDF"
                    required
                  />
                </label>
                <label className="form-field">
                  <span>File size</span>
                  <input
                    value={fileForm.size}
                    onChange={(event) =>
                      setFileForm((current) => ({ ...current, size: event.target.value }))
                    }
                    placeholder="3.8 MB"
                    required
                  />
                </label>
                <label className="form-field">
                  <span>URL</span>
                  <input
                    value={fileForm.url}
                    onChange={(event) =>
                      setFileForm((current) => ({ ...current, url: event.target.value }))
                    }
                    placeholder="#"
                    required
                  />
                </label>
              </div>
              <button type="submit" className="button" disabled={fileMutation.isPending}>
                <FilePlus2 size={16} />
                Publish material
              </button>
            </form>
          </Card>

          <Card title="Latest materials" description="Most recent files available to students">
            {filesQuery.data && filesQuery.data.length > 0 ? (
              <div className="table-wrapper">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Material</th>
                      <th>Category</th>
                      <th>Type</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filesQuery.data.slice(0, 6).map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="table-primary">
                            <strong>{item.title}</strong>
                            <span>{item.subjectName}</span>
                          </div>
                        </td>
                        <td>
                          <Badge variant={getFileVariant(item.category)}>
                            {formatFileCategory(item.category)}
                          </Badge>
                        </td>
                        <td>{item.type}</td>
                        <td>{formatDateTime(item.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No materials available"
                description="Use the form to publish the first file."
              />
            )}
          </Card>
        </div>
      ) : null}

      {activeSection === 'schedule' ? (
        <div className="content-grid content-grid--two">
          <Card title="Add schedule entry" description="Publish a lesson to the weekly timetable">
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                scheduleMutation.mutate(scheduleForm)
              }}
            >
              <div className="form-grid">
                <label className="form-field">
                  <span>Subject</span>
                  <select
                    value={scheduleForm.subjectId}
                    onChange={(event) =>
                      setScheduleForm((current) => ({ ...current, subjectId: event.target.value }))
                    }
                  >
                    {subjectOptions.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Day</span>
                  <select
                    value={scheduleForm.day}
                    onChange={(event) =>
                      setScheduleForm((current) => ({
                        ...current,
                        day: event.target.value as Weekday,
                      }))
                    }
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Start time</span>
                  <input
                    type="time"
                    value={scheduleForm.startTime}
                    onChange={(event) =>
                      setScheduleForm((current) => ({
                        ...current,
                        startTime: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-field">
                  <span>End time</span>
                  <input
                    type="time"
                    value={scheduleForm.endTime}
                    onChange={(event) =>
                      setScheduleForm((current) => ({
                        ...current,
                        endTime: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-field">
                  <span>Teacher</span>
                  <input
                    value={scheduleForm.teacherName}
                    onChange={(event) =>
                      setScheduleForm((current) => ({
                        ...current,
                        teacherName: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Classroom</span>
                  <input
                    value={scheduleForm.classroom}
                    onChange={(event) =>
                      setScheduleForm((current) => ({
                        ...current,
                        classroom: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Mode</span>
                  <select
                    value={scheduleForm.mode}
                    onChange={(event) =>
                      setScheduleForm((current) => ({
                        ...current,
                        mode: event.target.value as 'online' | 'offline',
                      }))
                    }
                  >
                    <option value="offline">Offline</option>
                    <option value="online">Online</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Session type</span>
                  <select
                    value={scheduleForm.sessionType}
                    onChange={(event) =>
                      setScheduleForm((current) => ({
                        ...current,
                        sessionType: event.target.value as 'Lecture' | 'Seminar' | 'Lab',
                      }))
                    }
                  >
                    <option value="Lecture">Lecture</option>
                    <option value="Seminar">Seminar</option>
                    <option value="Lab">Lab</option>
                  </select>
                </label>
              </div>
              <button type="submit" className="button" disabled={scheduleMutation.isPending}>
                Add schedule item
              </button>
            </form>
          </Card>

          <Card title="Recent schedule records" description="Latest timetable rows visible in the portal">
            {scheduleQuery.data && scheduleQuery.data.length > 0 ? (
              <div className="table-wrapper">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Time</th>
                      <th>Subject</th>
                      <th>Teacher</th>
                      <th>Mode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scheduleQuery.data.slice(0, 8).map((item) => (
                      <tr key={item.id}>
                        <td>{item.day}</td>
                        <td>
                          {item.startTime} - {item.endTime}
                        </td>
                        <td>{item.subjectName}</td>
                        <td>{item.teacherName}</td>
                        <td>{item.mode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No schedule entries"
                description="Create the first lesson record from the form."
              />
            )}
          </Card>
        </div>
      ) : null}

      {activeSection === 'exams' ? (
        <div className="content-grid content-grid--two">
          <Card title="Add exam record" description="Publish an exam date, classroom, and result status">
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                examMutation.mutate({
                  subjectName: examForm.subjectName,
                  date: examForm.date,
                  time: examForm.time,
                  classroom: examForm.classroom,
                  teacherName: examForm.teacherName,
                  status: examForm.status,
                  result: examForm.result ? Number(examForm.result) : undefined,
                  notes: examForm.notes || undefined,
                })
              }}
            >
              <div className="form-grid">
                <label className="form-field">
                  <span>Subject name</span>
                  <input
                    value={examForm.subjectName}
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, subjectName: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Date</span>
                  <input
                    type="date"
                    min={minimumExamDate}
                    value={examForm.date}
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, date: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Time</span>
                  <input
                    type="time"
                    min={minimumExamTime}
                    value={examForm.time}
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, time: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Classroom</span>
                  <input
                    value={examForm.classroom}
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, classroom: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Teacher</span>
                  <input
                    value={examForm.teacherName}
                    onChange={(event) =>
                      setExamForm((current) => ({
                        ...current,
                        teacherName: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Status</span>
                  <select
                    value={examForm.status}
                    onChange={(event) =>
                      setExamForm((current) => ({
                        ...current,
                        status: event.target.value as 'scheduled' | 'completed' | 'published',
                      }))
                    }
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                    <option value="published">Published</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Result</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={examForm.result}
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, result: event.target.value }))
                    }
                  />
                </label>
                <label className="form-field form-field--full">
                  <span>Notes</span>
                  <textarea
                    rows={3}
                    value={examForm.notes}
                    onChange={(event) =>
                      setExamForm((current) => ({ ...current, notes: event.target.value }))
                    }
                  />
                </label>
              </div>
              <button type="submit" className="button" disabled={examMutation.isPending}>
                Add exam
              </button>
            </form>
          </Card>

          <Card title="Exam records" description="Published exam schedule and result rows">
            {examsQuery.data && examsQuery.data.length > 0 ? (
              <div className="table-wrapper">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Date</th>
                      <th>Classroom</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examsQuery.data.map((exam) => (
                      <tr key={exam.id}>
                        <td>{exam.subjectName}</td>
                        <td>
                          {formatDate(exam.date)} {exam.time}
                        </td>
                        <td>{exam.classroom}</td>
                        <td>
                          <Badge variant={getExamVariant(exam.status)}>
                            {formatExamStatus(exam.status)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No exam records"
                description="Create the first exam entry from the form."
              />
            )}
          </Card>
        </div>
      ) : null}

      {activeSection === 'announcements' ? (
        <div className="content-grid content-grid--two">
          <Card title="Post announcement" description="Publish portal notices for students or parents">
            <form
              className="form-stack"
              onSubmit={(event) => {
                event.preventDefault()
                announcementMutation.mutate(announcementForm)
              }}
            >
              <div className="form-grid">
                <label className="form-field form-field--full">
                  <span>Title</span>
                  <input
                    value={announcementForm.title}
                    onChange={(event) =>
                      setAnnouncementForm((current) => ({
                        ...current,
                        title: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Author</span>
                  <input
                    value={announcementForm.author}
                    onChange={(event) =>
                      setAnnouncementForm((current) => ({
                        ...current,
                        author: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Audience</span>
                  <input
                    value={announcementForm.audience}
                    onChange={(event) =>
                      setAnnouncementForm((current) => ({
                        ...current,
                        audience: event.target.value,
                      }))
                    }
                    placeholder="All students"
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Priority</span>
                  <select
                    value={announcementForm.priority}
                    onChange={(event) =>
                      setAnnouncementForm((current) => ({
                        ...current,
                        priority: event.target.value as PriorityLevel,
                      }))
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
                <label className="form-field form-field--full">
                  <span>Body</span>
                  <textarea
                    rows={5}
                    value={announcementForm.body}
                    onChange={(event) =>
                      setAnnouncementForm((current) => ({
                        ...current,
                        body: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
              </div>
              <button
                type="submit"
                className="button"
                disabled={announcementMutation.isPending}
              >
                <Megaphone size={16} />
                Post announcement
              </button>
            </form>
          </Card>

          <Card title="Latest announcements" description="Current records in the portal announcement feed">
            {announcementsQuery.data && announcementsQuery.data.length > 0 ? (
              <div className="table-wrapper">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Announcement</th>
                      <th>Priority</th>
                      <th>Audience</th>
                      <th>Posted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {announcementsQuery.data.slice(0, 6).map((announcement) => (
                      <tr key={announcement.id}>
                        <td>
                          <div className="table-primary">
                            <strong>{announcement.title}</strong>
                            <span>{announcement.author}</span>
                          </div>
                        </td>
                        <td>
                          <Badge variant={getPriorityVariant(announcement.priority)}>
                            {formatPriority(announcement.priority)}
                          </Badge>
                        </td>
                        <td>{announcement.audience}</td>
                        <td>{formatDateTime(announcement.postedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No announcements"
                description="Use the form to post the first announcement."
              />
            )}
          </Card>
        </div>
      ) : null}
    </div>
  )
}
