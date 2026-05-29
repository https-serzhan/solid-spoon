import { useQuery } from '@tanstack/react-query'

import {
  getAnnouncements,
  getAssignments,
  getAttendance,
  getExams,
  getFiles,
  getGrades,
  getMessages,
  getNews,
  getPortalDataset,
  getSchedule,
  getStudentProfile,
  getStudents,
  getSubjects,
} from '@/services/portalService'
import { portalQueryKeys } from '@/services/queryKeys'

export function useStudentProfileQuery() {
  return useQuery({
    queryKey: portalQueryKeys.student,
    queryFn: getStudentProfile,
    staleTime: 1000 * 60 * 10,
  })
}

export function usePortalDatasetQuery() {
  return useQuery({
    queryKey: portalQueryKeys.dataset,
    queryFn: getPortalDataset,
    staleTime: 1000 * 30,
  })
}

export function useStudentsQuery() {
  return useQuery({
    queryKey: portalQueryKeys.students,
    queryFn: getStudents,
    staleTime: 1000 * 60 * 10,
  })
}

export function useSubjectsQuery() {
  return useQuery({
    queryKey: portalQueryKeys.subjects,
    queryFn: getSubjects,
    staleTime: 1000 * 60 * 10,
  })
}

export function useGradesQuery() {
  return useQuery({
    queryKey: portalQueryKeys.grades,
    queryFn: getGrades,
    staleTime: 1000 * 60 * 5,
  })
}

export function useScheduleQuery() {
  return useQuery({
    queryKey: portalQueryKeys.schedule,
    queryFn: getSchedule,
    staleTime: 1000 * 60 * 5,
  })
}

export function useAssignmentsQuery() {
  return useQuery({
    queryKey: portalQueryKeys.assignments,
    queryFn: getAssignments,
    staleTime: 1000 * 60 * 2,
  })
}

export function useAttendanceQuery() {
  return useQuery({
    queryKey: portalQueryKeys.attendance,
    queryFn: getAttendance,
    staleTime: 1000 * 60 * 5,
  })
}

export function useMessagesQuery() {
  return useQuery({
    queryKey: portalQueryKeys.messages,
    queryFn: getMessages,
    staleTime: 1000 * 30,
  })
}

export function useFilesQuery() {
  return useQuery({
    queryKey: portalQueryKeys.files,
    queryFn: getFiles,
    staleTime: 1000 * 60 * 10,
  })
}

export function useExamsQuery() {
  return useQuery({
    queryKey: portalQueryKeys.exams,
    queryFn: getExams,
    staleTime: 1000 * 60 * 10,
  })
}

export function useAnnouncementsQuery() {
  return useQuery({
    queryKey: portalQueryKeys.announcements,
    queryFn: getAnnouncements,
    staleTime: 1000 * 60 * 2,
  })
}

export function useNewsQuery() {
  return useQuery({
    queryKey: portalQueryKeys.news,
    queryFn: getNews,
    staleTime: 1000 * 60 * 2,
  })
}
