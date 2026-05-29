export type ThemeMode = 'light' | 'dark'

export type LessonMode = 'online' | 'offline'
export type PriorityLevel = 'low' | 'medium' | 'high'
export type AssignmentStatus = 'pending' | 'submitted' | 'reviewed' | 'late'
export type FileCategory = 'lecture' | 'presentation' | 'lab' | 'practical'
export type ExamStatus = 'scheduled' | 'completed' | 'published'
export type MessageChannelType = 'teacher' | 'group' | 'announcement'
export type MessageRole = 'student' | 'teacher' | 'admin' | 'peer'

export interface Student {
  id: string
  fullName: string
  group: string
  department: string
  year: number
  studentId: string
  subjectIds: string[]
  avatarUrl: string
  mentor: string
  campus: string
  contact: {
    email: string
    phone: string
    address: string
    emergencyContact: string
  }
}

export interface Subject {
  id: string
  code: string
  name: string
  teacherName: string
  credits: number
  classroom: string
}

export interface Grade {
  id: string
  studentId: string
  subjectId: string
  coursework: number
  midterm: number
  final: number
  total: number
  letter: string
}

export interface SubmissionFile {
  id: string
  name: string
  size: string
  url?: string
}

export interface AssignmentSubmission {
  studentId: string
  submittedAt: string
  comment?: string
  files: SubmissionFile[]
  awardedScore?: number
  reviewNote?: string
  reviewedAt?: string
}

export interface ScheduleItem {
  id: string
  day: Weekday
  subjectId: string
  subjectName: string
  teacherName: string
  classroom: string
  startTime: string
  endTime: string
  mode: LessonMode
  sessionType: 'Lecture' | 'Seminar' | 'Lab'
}

export interface Assignment {
  id: string
  subjectId: string
  subjectName: string
  title: string
  description: string
  teacherName: string
  deadline: string
  maxScore: number
  status: AssignmentStatus
  attachments: string[]
  submittedAt?: string
  submissionComment?: string
  submittedFiles?: SubmissionFile[]
  awardedScore?: number
  reviewNote?: string
  reviewedAt?: string
  submissions?: AssignmentSubmission[]
}

export interface AttendanceRecord {
  subjectId: string
  subjectName: string
  attended: number
  missed: number
  late: number
  total: number
}

export interface Attendance {
  attended: number
  missed: number
  late: number
  total: number
  percentage: number
  streak: number
  records: AttendanceRecord[]
}

export type AttendanceByStudent = Record<string, Attendance>

export interface MessageAttachment {
  id: string
  name: string
  size: string
}

export interface MessageChannel {
  id: string
  title: string
  description: string
  type: MessageChannelType
  participants: string[]
  unreadCount: number
}

export interface Message {
  id: string
  channelId: string
  senderName: string
  senderRole: MessageRole
  content: string
  sentAt: string
  isOwn: boolean
  attachments?: MessageAttachment[]
}

export interface FileItem {
  id: string
  title: string
  subjectName: string
  category: FileCategory
  size: string
  type: string
  updatedAt: string
  url: string
}

export interface Exam {
  id: string
  subjectName: string
  date: string
  time: string
  classroom: string
  teacherName: string
  status: ExamStatus
  result?: number
  notes?: string
}

export interface Announcement {
  id: string
  title: string
  body: string
  postedAt: string
  author: string
  priority: PriorityLevel
  audience: string
}

export interface NewsItem {
  id: string
  title: string
  excerpt: string
  postedAt: string
  category: string
  readTime: string
}

export type Weekday =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'

export interface PortalMessagesPayload {
  channels: MessageChannel[]
  messages: Message[]
}

export interface PortalDataset {
  student: Student
  students: Student[]
  subjects: Subject[]
  grades: Grade[]
  schedule: ScheduleItem[]
  assignments: Assignment[]
  attendance: Attendance
  attendanceByStudent: AttendanceByStudent
  messages: PortalMessagesPayload
  files: FileItem[]
  exams: Exam[]
  announcements: Announcement[]
  news: NewsItem[]
}
