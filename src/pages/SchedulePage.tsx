import { useMemo, useState } from 'react'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { useScheduleQuery, useSubjectsQuery } from '@/services/usePortalQueries'
import type { ScheduleItem } from '@/types/portal'
import { WEEKDAYS } from '@/utils/schedule'

const termOptions = [
  '(2024 - 2025) 1.term',
  '(2024 - 2025) 2.term',
  '(2025 - 2026) 1.term',
  '(2025 - 2026) 2.term',
]

function ScheduleSkeleton() {
  return (
    <div className="page">
      <PageHeader title="Course Schedule" />
      <Skeleton className="skeleton--panel" />
      <Skeleton className="skeleton--panel" />
    </div>
  )
}

export default function SchedulePage() {
  const scheduleQuery = useScheduleQuery()
  const subjectsQuery = useSubjectsQuery()
  const [scheduleType, setScheduleType] = useState<'individual' | 'speciality'>('individual')
  const [selectedTerm, setSelectedTerm] = useState('(2025 - 2026) 2.term')
  const [visibleTerm, setVisibleTerm] = useState('(2025 - 2026) 2.term')
  const [showDetails, setShowDetails] = useState(false)

  const subjectMap = useMemo(
    () => new Map((subjectsQuery.data ?? []).map((subject) => [subject.id, subject])),
    [subjectsQuery.data],
  )

  const timeSlots = useMemo(() => {
    if (!scheduleQuery.data) {
      return []
    }

    return [...scheduleQuery.data]
      .sort((left, right) => left.startTime.localeCompare(right.startTime))
      .reduce<Array<{ startTime: string; endTime: string }>>((slots, item) => {
        const key = `${item.startTime}-${item.endTime}`
        if (slots.some((slot) => `${slot.startTime}-${slot.endTime}` === key)) {
          return slots
        }

        slots.push({ startTime: item.startTime, endTime: item.endTime })
        return slots
      }, [])
  }, [scheduleQuery.data])

  const scheduleMatrix = useMemo(() => {
    const matrix = new Map<string, ScheduleItem>()

    for (const item of scheduleQuery.data ?? []) {
      matrix.set(`${item.day}-${item.startTime}-${item.endTime}`, item)
    }

    return matrix
  }, [scheduleQuery.data])

  if (scheduleQuery.isPending || subjectsQuery.isPending) {
    return <ScheduleSkeleton />
  }

  if (scheduleQuery.isError || subjectsQuery.isError) {
    return (
      <div className="page">
        <PageHeader title="Course Schedule" />
        <ErrorState
          title="Unable to load schedule"
          description="The weekly timetable is temporarily unavailable."
          onAction={() => {
            void Promise.all([scheduleQuery.refetch(), subjectsQuery.refetch()])
          }}
        />
      </div>
    )
  }

  if (!scheduleQuery.data || scheduleQuery.data.length === 0) {
    return (
      <div className="page">
        <PageHeader title="Course Schedule" />
        <EmptyState
          title="No classes scheduled"
          description="The weekly timetable will appear once it is published."
        />
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader title="Course Schedule" />

      <section className="schedule-panel">
        <div className="schedule-controls">
          <div className="schedule-controls__row">
            <div className="schedule-controls__group">
              <div className="schedule-controls__label">Schedule type</div>
              <div className="schedule-controls__type">
                <label>
                  <input
                    type="radio"
                    name="schedule-type"
                    checked={scheduleType === 'individual'}
                    onChange={() => setScheduleType('individual')}
                  />
                  <span>Individual</span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="schedule-type"
                    checked={scheduleType === 'speciality'}
                    onChange={() => setScheduleType('speciality')}
                  />
                  <span>Speciality</span>
                </label>
              </div>
            </div>

            <div className="schedule-controls__group">
              <div className="schedule-controls__label">Year and Term</div>
              <div className="schedule-controls__actions">
                <select
                  value={selectedTerm}
                  onChange={(event) => setSelectedTerm(event.target.value)}
                >
                  {termOptions.map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="schedule-mini-button"
                  onClick={() => setVisibleTerm(selectedTerm)}
                >
                  Show
                </button>
              </div>
            </div>
          </div>

          <div className="schedule-controls__footer">
            <button
              type="button"
              className="schedule-mini-button"
              onClick={() => window.print()}
            >
              Print
            </button>
            <label className="schedule-controls__details">
              <span>Details</span>
              <input
                type="checkbox"
                checked={showDetails}
                onChange={(event) => setShowDetails(event.target.checked)}
              />
            </label>
          </div>
        </div>

        <div className="schedule-term-label">{visibleTerm.replace(/[()]/g, '')}</div>

        <div className="table-wrapper">
          <table className="schedule-matrix">
            <thead>
              <tr>
                <th>Day/Hour</th>
                {WEEKDAYS.map((day) => (
                  <th key={day}>{day.slice(0, 2)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((slot) => (
                <tr key={`${slot.startTime}-${slot.endTime}`}>
                  <td className="schedule-matrix__time">
                    <strong>{slot.startTime}</strong>
                    <span>{slot.endTime}</span>
                  </td>
                  {WEEKDAYS.map((day) => {
                    const item = scheduleMatrix.get(`${day}-${slot.startTime}-${slot.endTime}`)
                    const subject = item ? subjectMap.get(item.subjectId) : null

                    return (
                      <td key={`${day}-${slot.startTime}`}>
                        {item ? (
                          <article className="schedule-event">
                            <div className="schedule-event__content">
                              <strong>
                                {subject?.code ?? item.subjectName}{' '}
                                <span>[{item.sessionType[0]}]</span>
                              </strong>
                              <span>{item.classroom}</span>
                              {showDetails ? (
                                <>
                                  <span>{item.teacherName}</span>
                                  <span>{item.mode === 'online' ? 'Online lesson' : 'Offline lesson'}</span>
                                </>
                              ) : null}
                            </div>
                          </article>
                        ) : null}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
