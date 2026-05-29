import { CalendarDays, FileCheck2, NotebookPen, School } from 'lucide-react'
import { useMemo } from 'react'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { useExamsQuery } from '@/services/usePortalQueries'
import { formatDate } from '@/utils/format'
import { formatExamStatus, getExamVariant } from '@/utils/badges'

function ExamsSkeleton() {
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

export default function ExamsPage() {
  const examsQuery = useExamsQuery()

  const publishedResults = useMemo(
    () => examsQuery.data?.filter((exam) => exam.status === 'published') ?? [],
    [examsQuery.data],
  )
  const scheduledExams = useMemo(
    () => examsQuery.data?.filter((exam) => exam.status === 'scheduled') ?? [],
    [examsQuery.data],
  )

  if (examsQuery.isPending) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Assessments"
          title="Exams"
          description="Exam dates, venues, and published results."
        />
        <ExamsSkeleton />
      </div>
    )
  }

  if (examsQuery.isError) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Assessments"
          title="Exams"
          description="Exam dates, venues, and published results."
        />
        <ErrorState
          title="Unable to load exams"
          description="Exam records are temporarily unavailable."
          onAction={() => {
            void examsQuery.refetch()
          }}
        />
      </div>
    )
  }

  if (!examsQuery.data || examsQuery.data.length === 0) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Assessments"
          title="Exams"
          description="Exam dates, venues, and published results."
        />
        <EmptyState
          title="No exams scheduled"
          description="Exam records will appear once the assessment timetable is published."
        />
      </div>
    )
  }

  const nextExam = scheduledExams[0]

  return (
    <div className="page">
      <PageHeader
        eyebrow="Assessments"
        title="Exams"
        description="Exam dates, venues, and published results."
      />

      <div className="stats-grid">
        <MetricCard
          label="Scheduled exams"
          value={String(scheduledExams.length)}
          helper="Upcoming assessments"
          icon={CalendarDays}
        />
        <MetricCard
          label="Published results"
          value={String(publishedResults.length)}
          helper="Released after moderation"
          icon={FileCheck2}
        />
        <MetricCard
          label="Next exam"
          value={nextExam ? formatDate(nextExam.date) : 'Not scheduled'}
          helper={nextExam?.subjectName ?? 'No pending assessments'}
          icon={NotebookPen}
        />
        <MetricCard
          label="Exam venue"
          value={nextExam?.classroom ?? 'TBD'}
          helper={nextExam?.teacherName ?? 'Awaiting details'}
          icon={School}
        />
      </div>

      <div className="content-grid content-grid--two">
        <Card title="Upcoming exams" description="Date, time, and auditorium details">
          {scheduledExams.length === 0 ? (
            <EmptyState
              title="No upcoming exams"
              description="There are no scheduled assessments in the current view."
            />
          ) : (
            <div className="stack">
              {scheduledExams.map((exam) => (
                <article key={exam.id} className="feed-item">
                  <div className="feed-item__meta">
                    <Badge variant={getExamVariant(exam.status)}>
                      {formatExamStatus(exam.status)}
                    </Badge>
                    <span>{exam.classroom}</span>
                  </div>
                  <h3 className="feed-item__title">{exam.subjectName}</h3>
                  <p className="feed-item__body">
                    {formatDate(exam.date)} • {exam.time} • {exam.teacherName}
                  </p>
                  {exam.notes ? <span className="feed-item__date">{exam.notes}</span> : null}
                </article>
              ))}
            </div>
          )}
        </Card>

        <Card title="Results" description="Published outcomes for completed exams">
          {publishedResults.length === 0 ? (
            <EmptyState
              title="No results published"
              description="Results will appear here once they are released."
            />
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Date</th>
                    <th>Room</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {publishedResults.map((exam) => (
                    <tr key={exam.id}>
                      <td>{exam.subjectName}</td>
                      <td>{formatDate(exam.date)}</td>
                      <td>{exam.classroom}</td>
                      <td>
                        <Badge variant="success">{String(exam.result ?? 'Pending')}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
