import { Award, BookOpen, GraduationCap, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Skeleton } from '@/components/ui/Skeleton'
import { useGradesQuery, useSubjectsQuery } from '@/services/usePortalQueries'
import { calculateAverageGrade, calculateGpa, getGradeTone } from '@/utils/grade'

function GradesSkeleton() {
  return (
    <>
      <div className="stats-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="skeleton--card" />
        ))}
      </div>
      <Skeleton className="skeleton--panel" />
    </>
  )
}

export default function GradesPage() {
  const gradesQuery = useGradesQuery()
  const subjectsQuery = useSubjectsQuery()

  const isLoading = gradesQuery.isPending || subjectsQuery.isPending
  const isError = gradesQuery.isError || subjectsQuery.isError

  const rows = useMemo(() => {
    if (!gradesQuery.data || !subjectsQuery.data) {
      return []
    }

    return gradesQuery.data
      .map((grade) => {
        const subject = subjectsQuery.data.find((item) => item.id === grade.subjectId)
        return subject ? { grade, subject } : null
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((left, right) => right.grade.total - left.grade.total)
  }, [gradesQuery.data, subjectsQuery.data])

  const gpa = useMemo(
    () =>
      gradesQuery.data && subjectsQuery.data
        ? calculateGpa(gradesQuery.data, subjectsQuery.data)
        : 0,
    [gradesQuery.data, subjectsQuery.data],
  )

  const average = useMemo(
    () => (gradesQuery.data ? calculateAverageGrade(gradesQuery.data) : 0),
    [gradesQuery.data],
  )

  if (isLoading) {
    return (
      <div className="page">
        <PageHeader
          title="Grades List"
          description="Per-subject grade details and current weighted performance."
        />
        <GradesSkeleton />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="page">
        <PageHeader
          title="Grades List"
          description="Per-subject grade details and current weighted performance."
        />
        <ErrorState
          title="Unable to load marks"
          description="The markbook is temporarily unavailable."
          onAction={() => {
            void gradesQuery.refetch()
            void subjectsQuery.refetch()
          }}
        />
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="page">
        <PageHeader
          title="Grades List"
          description="Per-subject grade details and current weighted performance."
        />
        <EmptyState
          title="No marks published"
          description="Teacher marks will appear here after checking."
        />
      </div>
    )
  }

  const topSubject = rows[0].subject.name
  const totalCredits = rows.reduce((sum, row) => sum + row.subject.credits, 0)

  return (
    <div className="page">
      <PageHeader
        title="Grades List"
        description="Per-subject grade details and current weighted performance."
      />

      <div className="stats-grid">
        <MetricCard
          label="Average mark"
          value={`${average}%`}
          helper="Across all published subjects"
          icon={TrendingUp}
        />
        <MetricCard
          label="Weighted score"
          value={gpa.toFixed(2)}
          helper="Adjusted by weekly lesson hours"
          icon={GraduationCap}
        />
        <MetricCard
          label="Top subject"
          value={topSubject}
          helper="Strongest current subject"
          icon={Award}
        />
        <MetricCard
          label="Hours per week"
          value={String(totalCredits)}
          helper="Current class workload"
          icon={BookOpen}
        />
      </div>

      <Card title="Markbook" description="Current scores by subject">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Hours/week</th>
                <th>Classwork</th>
                <th>Checkpoint</th>
                <th>Term</th>
                <th>Total</th>
                <th>Letter</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ grade, subject }) => (
                <tr key={grade.id}>
                  <td>
                    <div className="table-primary">
                      <strong>{subject.name}</strong>
                      <span>{subject.teacherName}</span>
                    </div>
                  </td>
                  <td>{subject.credits}</td>
                  <td>{grade.coursework}%</td>
                  <td>{grade.midterm}%</td>
                  <td>{grade.final}%</td>
                  <td>
                    <div className="table-score">
                      <span>{grade.total}%</span>
                      <ProgressBar
                        value={grade.total}
                        tone={getGradeTone(grade.total) === 'success' ? 'success' : 'accent'}
                      />
                    </div>
                  </td>
                  <td>
                    <Badge
                      variant={
                        getGradeTone(grade.total) === 'danger'
                          ? 'danger'
                          : getGradeTone(grade.total) === 'warning'
                            ? 'warning'
                            : getGradeTone(grade.total) === 'info'
                              ? 'info'
                              : 'success'
                      }
                    >
                      {grade.letter}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
