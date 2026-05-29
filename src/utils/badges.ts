import type {
  AssignmentStatus,
  ExamStatus,
  FileCategory,
  LessonMode,
  MessageChannelType,
  PriorityLevel,
} from '@/types/portal'

export function getAssignmentVariant(status: AssignmentStatus) {
  switch (status) {
    case 'submitted':
      return 'success'
    case 'reviewed':
      return 'info'
    case 'late':
      return 'danger'
    default:
      return 'accent'
  }
}

export function formatAssignmentStatus(status: AssignmentStatus) {
  switch (status) {
    case 'submitted':
      return 'Submitted'
    case 'reviewed':
      return 'Reviewed'
    case 'late':
      return 'Late'
    default:
      return 'Pending'
  }
}

export function getPriorityVariant(priority: PriorityLevel) {
  switch (priority) {
    case 'high':
      return 'danger'
    case 'medium':
      return 'warning'
    default:
      return 'info'
  }
}

export function formatPriority(priority: PriorityLevel) {
  return `${priority.charAt(0).toUpperCase()}${priority.slice(1)} priority`
}

export function getLessonModeVariant(mode: LessonMode) {
  return mode === 'online' ? 'info' : 'success'
}

export function getExamVariant(status: ExamStatus) {
  switch (status) {
    case 'published':
      return 'success'
    case 'completed':
      return 'info'
    default:
      return 'accent'
  }
}

export function formatExamStatus(status: ExamStatus) {
  switch (status) {
    case 'published':
      return 'Result published'
    case 'completed':
      return 'Completed'
    default:
      return 'Scheduled'
  }
}

export function getFileVariant(category: FileCategory) {
  switch (category) {
    case 'lab':
      return 'warning'
    case 'presentation':
      return 'accent'
    case 'practical':
      return 'info'
    default:
      return 'success'
  }
}

export function formatFileCategory(category: FileCategory) {
  switch (category) {
    case 'lab':
      return 'Lab set'
    case 'presentation':
      return 'Presentation'
    case 'practical':
      return 'Worksheet'
    default:
      return 'Lesson notes'
  }
}

export function getMessageChannelVariant(type: MessageChannelType) {
  switch (type) {
    case 'teacher':
      return 'accent'
    case 'group':
      return 'info'
    default:
      return 'warning'
  }
}

export function formatMessageChannelType(type: MessageChannelType) {
  switch (type) {
    case 'teacher':
      return 'Teacher'
    case 'group':
      return 'Group chat'
    default:
      return 'School'
  }
}
