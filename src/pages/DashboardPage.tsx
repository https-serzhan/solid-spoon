import { useMemo } from 'react'

import { EmptyState } from '@/components/states/EmptyState'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { ProgressBar } from '@/components/ui/ProgressBar'
import {
  useAnnouncementsQuery,
  useAssignmentsQuery,
  useAttendanceQuery,
  useGradesQuery,
  useNewsQuery,
  useScheduleQuery,
  useStudentProfileQuery,
  useSubjectsQuery,
} from '@/services/usePortalQueries'
import { formatDate, getRelativeDeadline } from '@/utils/format'
import { calculateAverageGrade, calculateGpa } from '@/utils/grade'
import { getUpcomingLessons } from '@/utils/schedule'

export default function DashboardPage() {
  const studentQuery = useStudentProfileQuery()
  const gradesQuery = useGradesQuery()
  const subjectsQuery = useSubjectsQuery()
  const scheduleQuery = useScheduleQuery()
  const assignmentsQuery = useAssignmentsQuery()
  const attendanceQuery = useAttendanceQuery()
  const announcementsQuery = useAnnouncementsQuery()
  const newsQuery = useNewsQuery()

  const averageGrade = useMemo(
    () => (gradesQuery.data ? calculateAverageGrade(gradesQuery.data) : null),
    [gradesQuery.data],
  )

  const gpa = useMemo(
    () =>
      gradesQuery.data && subjectsQuery.data
        ? calculateGpa(gradesQuery.data, subjectsQuery.data)
        : null,
    [gradesQuery.data, subjectsQuery.data],
  )

  const nextLesson = useMemo(
    () => (scheduleQuery.data ? getUpcomingLessons(scheduleQuery.data, 1)[0] : undefined),
    [scheduleQuery.data],
  )

  const nextAssignment = useMemo(
    () =>
      assignmentsQuery.data
        ? [...assignmentsQuery.data].sort(
            (left, right) =>
              new Date(left.deadline).getTime() - new Date(right.deadline).getTime(),
          )[0]
        : undefined,
    [assignmentsQuery.data],
  )

  const totalHours = useMemo(
    () => subjectsQuery.data?.reduce((sum, subject) => sum + subject.credits, 0) ?? null,
    [subjectsQuery.data],
  )

  return (
    <div className="page">
      <PageHeader
        title="Home page"
        description="Main record, current study information, and the nearest academic updates."
      />

      <Card className="home-profile-card">
        <div className="home-profile-card__avatar">
          <Avatar
            src={studentQuery.data?.avatarUrl}
            name={studentQuery.data?.fullName ?? 'Student'}
            size="lg"
          />
        </div>

        <div className="table-wrapper">
          <table className="data-table data-table--compact">
            <tbody>
              <tr>
                <th>Student №</th>
                <td>{studentQuery.data?.studentId ?? 'Loading...'}</td>
              </tr>
              <tr>
                <th>Fullname</th>
                <td>{studentQuery.data?.fullName ?? 'Loading...'}</td>
              </tr>
              <tr>
                <th>Program / Class</th>
                <td>
                  {studentQuery.data
                    ? `${studentQuery.data.department} / ${studentQuery.data.group}`
                    : 'Loading...'}
                </td>
              </tr>
              <tr>
                <th>Advisor</th>
                <td>{studentQuery.data?.mentor ?? 'Loading...'}</td>
              </tr>
              <tr>
                <th>Status</th>
                <td>Studying</td>
              </tr>
              <tr>
                <th>Average grade</th>
                <td>{averageGrade !== null ? `${averageGrade}%` : 'Loading...'}</td>
              </tr>
              <tr>
                <th>Attendance</th>
                <td>
                  {attendanceQuery.data
                    ? `${attendanceQuery.data.percentage.toFixed(1)}%`
                    : 'Loading...'}
                </td>
              </tr>
              <tr>
                <th>Weekly load</th>
                <td>{totalHours !== null ? `${totalHours} hours` : 'Loading...'}</td>
              </tr>
              <tr>
                <th>Email</th>
                <td>{studentQuery.data?.contact.email ?? 'Loading...'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="content-grid content-grid--dashboard">
        <Card title="Next lesson" description="Nearest item from the course schedule">
          {nextLesson ? (
            <table className="data-table data-table--compact">
              <tbody>
                <tr>
                  <th>Subject</th>
                  <td>{nextLesson.subjectName}</td>
                </tr>
                <tr>
                  <th>Day</th>
                  <td>{nextLesson.day}</td>
                </tr>
                <tr>
                  <th>Time</th>
                  <td>
                    {nextLesson.startTime} - {nextLesson.endTime}
                  </td>
                </tr>
                <tr>
                  <th>Teacher</th>
                  <td>{nextLesson.teacherName}</td>
                </tr>
                <tr>
                  <th>Room</th>
                  <td>{nextLesson.classroom}</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <EmptyState
              title="No lesson found"
              description="Upcoming schedule data will appear here."
            />
          )}
        </Card>

        <Card title="Nearest deadline" description="Closest homework or coursework item">
          {nextAssignment ? (
            <table className="data-table data-table--compact">
              <tbody>
                <tr>
                  <th>Title</th>
                  <td>{nextAssignment.title}</td>
                </tr>
                <tr>
                  <th>Subject</th>
                  <td>{nextAssignment.subjectName}</td>
                </tr>
                <tr>
                  <th>Deadline</th>
                  <td>{formatDate(nextAssignment.deadline)}</td>
                </tr>
                <tr>
                  <th>Time left</th>
                  <td>{getRelativeDeadline(nextAssignment.deadline)}</td>
                </tr>
                <tr>
                  <th>Status</th>
                  <td>{nextAssignment.status}</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <EmptyState
              title="No deadline found"
              description="Homework deadlines will appear here."
            />
          )}
        </Card>
      </div>

      <div className="content-grid content-grid--dashboard">
        <Card title="University news" description="Recent news and updates from the institution">
          {newsQuery.data && newsQuery.data.length > 0 ? (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>News</th>
                    <th>Category</th>
                  </tr>
                </thead>
                <tbody>
                  {newsQuery.data.slice(0, 3).map((item) => (
                    <tr key={item.id}>
                      <td>{formatDate(item.postedAt)}</td>
                      <td>
                        <div className="table-primary">
                          <strong>{item.title}</strong>
                          <span>{item.excerpt}</span>
                        </div>
                      </td>
                      <td>{item.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No news items"
              description="University news will appear here once published."
            />
          )}
        </Card>

        <Card title="GPA overview" description="Current weighted performance across all active subjects">
          {gradesQuery.data && subjectsQuery.data ? (
            <div className="stack">
              <table className="data-table data-table--compact">
                <tbody>
                  <tr>
                    <th>Current GPA</th>
                    <td>{gpa?.toFixed(2) ?? '0.00'}</td>
                  </tr>
                  <tr>
                    <th>Average grade</th>
                    <td>{averageGrade !== null ? `${averageGrade}%` : '0%'}</td>
                  </tr>
                </tbody>
              </table>

              {gradesQuery.data.slice(0, 4).map((grade) => {
                const subject = subjectsQuery.data.find((item) => item.id === grade.subjectId)

                if (!subject) {
                  return null
                }

                return (
                  <div key={grade.id} className="subject-progress">
                    <div className="subject-progress__top">
                      <strong>{subject.name}</strong>
                      <span>{grade.total}%</span>
                    </div>
                    <ProgressBar value={grade.total} tone="accent" />
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState
              title="No grade overview"
              description="Weighted grade details will appear here once records are available."
            />
          )}
        </Card>
      </div>

      <Card title="Latest announcements" description="Recent items published to the student portal">
        {announcementsQuery.data && announcementsQuery.data.length > 0 ? (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Audience</th>
                </tr>
              </thead>
              <tbody>
                {announcementsQuery.data.slice(0, 5).map((item) => (
                  <tr key={item.id}>
                    <td>{formatDate(item.postedAt)}</td>
                    <td>
                      <div className="table-primary">
                        <strong>{item.title}</strong>
                        <span>{item.body}</span>
                      </div>
                    </td>
                    <td>{item.author}</td>
                    <td>{item.audience}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No announcements"
            description="Published items will appear here once available."
          />
        )}
      </Card>
    </div>
  )
}
