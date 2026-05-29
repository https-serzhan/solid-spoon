import { CalendarCheck2, CircleAlert, Percent, TrendingUp } from 'lucide-react'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Card } from '@/components/ui/Card'
import { DonutProgress } from '@/components/ui/DonutProgress'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Skeleton } from '@/components/ui/Skeleton'
import { useAttendanceQuery } from '@/services/usePortalQueries'

function AttendanceSkeleton() {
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

export default function AttendancePage() {
  const attendanceQuery = useAttendanceQuery()

  if (attendanceQuery.isPending) {
    return (
      <div className="page">
        <PageHeader
          title="Electronic Attendance"
          description="Attendance totals, missed classes, and subject-level breakdown."
        />
        <AttendanceSkeleton />
      </div>
    )
  }

  if (attendanceQuery.isError) {
    return (
      <div className="page">
        <PageHeader
          title="Electronic Attendance"
          description="Attendance totals, missed classes, and subject-level breakdown."
        />
        <ErrorState
          title="Unable to load attendance"
          description="Attendance records are temporarily unavailable."
          onAction={() => {
            void attendanceQuery.refetch()
          }}
        />
      </div>
    )
  }

  if (!attendanceQuery.data || attendanceQuery.data.records.length === 0) {
    return (
      <div className="page">
        <PageHeader
          title="Electronic Attendance"
          description="Attendance totals, missed classes, and subject-level breakdown."
        />
        <EmptyState
          title="No attendance data"
          description="Attendance records will appear after classes are logged."
        />
      </div>
    )
  }

  const attendance = attendanceQuery.data

  return (
    <div className="page">
      <PageHeader
        title="Electronic Attendance"
        description="Attendance totals, missed classes, and subject-level breakdown."
      />

      <div className="stats-grid">
        <MetricCard
          label="Attended classes"
          value={String(attendance.attended)}
          helper="Recorded as present"
          icon={CalendarCheck2}
        />
        <MetricCard
          label="Missed classes"
          value={String(attendance.missed)}
          helper="Marked as absent"
          icon={CircleAlert}
        />
        <MetricCard
          label="Attendance rate"
          value={`${attendance.percentage.toFixed(1)}%`}
          helper="Across all registered classes"
          icon={Percent}
        />
        <MetricCard
          label="Current streak"
          value={`${attendance.streak} classes`}
          helper="Consecutive attended sessions"
          icon={TrendingUp}
        />
      </div>

      <div className="content-grid content-grid--two">
        <Card title="Attendance overview" description="Current term participation">
          <div className="attendance-overview">
            <DonutProgress
              value={attendance.percentage}
              label="Present"
              caption={`${attendance.attended} attended out of ${attendance.total}`}
            />
            <div className="attendance-overview__summary">
              <div className="summary-row">
                <span>Late arrivals</span>
                <strong>{attendance.late}</strong>
              </div>
              <div className="summary-row">
                <span>Missed</span>
                <strong>{attendance.missed}</strong>
              </div>
              <div className="summary-row">
                <span>Total classes</span>
                <strong>{attendance.total}</strong>
              </div>
            </div>
          </div>
        </Card>

        <Card title="By subject" description="Attendance rate for each course">
          <div className="stack">
            {attendance.records.map((record) => {
              const percentage = (record.attended / record.total) * 100
              return (
                <div key={record.subjectId} className="subject-progress">
                  <div className="subject-progress__top">
                    <div>
                      <strong>{record.subjectName}</strong>
                      <p>
                        {record.attended} present • {record.missed} missed
                      </p>
                    </div>
                    <span>{percentage.toFixed(1)}%</span>
                  </div>
                  <ProgressBar
                    value={percentage}
                    tone={percentage >= 90 ? 'success' : percentage >= 75 ? 'accent' : 'warning'}
                  />
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
