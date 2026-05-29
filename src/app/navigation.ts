import type { LucideIcon } from 'lucide-react'
import {
  BellRing,
  CalendarDays,
  ChartColumnBig,
  ClipboardList,
  Files,
  IdCard,
  MessageSquareText,
  Megaphone,
  ScrollText,
  Settings,
  Users,
} from 'lucide-react'
import { Home } from 'lucide-react'

import type { UserRole } from '@/types/auth'

export interface NavigationItem {
  label: string
  to: string
  icon: LucideIcon
}

export interface NavigationSection {
  title: string
  items: NavigationItem[]
}

export const studentNavigationSections: NavigationSection[] = [
  {
    title: 'Academic Operations',
    items: [
      { label: 'Homework', to: '/assignments', icon: ClipboardList },
      { label: 'Assessments', to: '/exams', icon: ScrollText },
    ],
  },
  {
    title: 'Information',
    items: [
      { label: 'Grades List', to: '/grades', icon: ChartColumnBig },
      { label: 'Course Schedule', to: '/schedule', icon: CalendarDays },
      { label: 'Electronic Attendance', to: '/attendance', icon: BellRing },
      { label: 'Materials', to: '/files', icon: Files },
    ],
  },
  {
    title: 'Services',
    items: [{ label: 'Messages', to: '/messages', icon: MessageSquareText }],
  },
  {
    title: 'Profile',
    items: [
      { label: 'Settings', to: '/settings', icon: Settings },
      { label: 'My Profile', to: '/profile', icon: IdCard },
    ],
  },
]

export const adminNavigationSections: NavigationSection[] = [
  {
    title: 'Admin Panel',
    items: [
      { label: 'Students', to: '/admin/students', icon: Users },
      { label: 'Attendance', to: '/admin/attendance', icon: BellRing },
      { label: 'Grades', to: '/admin/grades', icon: ChartColumnBig },
      { label: 'Assignments', to: '/admin/assignments', icon: ClipboardList },
      { label: 'Materials', to: '/admin/materials', icon: Files },
      { label: 'Schedule', to: '/admin/schedule', icon: CalendarDays },
      { label: 'Exams', to: '/admin/exams', icon: ScrollText },
      { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
    ],
  },
]

export function getNavigationSections(role: UserRole): NavigationSection[] {
  return role === 'admin' ? adminNavigationSections : studentNavigationSections
}

export function getDefaultRouteForRole(role: UserRole) {
  return role === 'admin' ? '/admin/students' : '/dashboard'
}

export function getHomeNavigationItem(role: UserRole): NavigationItem {
  if (role === 'admin') {
    return { label: 'Admin home', to: '/admin/students', icon: Home }
  }

  return { label: 'Home page', to: '/dashboard', icon: Home }
}

export const primaryNavigation = studentNavigationSections.flatMap((section) => section.items)
export const secondaryNavigation: NavigationItem[] = []

export const portalTitle = 'Student Information System'
export const portalSubtitle = 'A compact information space for grades, schedules, records, and services.'
export const portalGuideHref = 'https://my.sdu.edu.kz/common/download/handbook.pdf'
