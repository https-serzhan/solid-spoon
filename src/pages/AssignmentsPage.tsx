import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Clock3, FileUp, NotebookText, Trash2 } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { portalQueryKeys } from '@/services/queryKeys'
import { submitAssignment } from '@/services/portalService'
import { useAssignmentsQuery } from '@/services/usePortalQueries'
import type { SubmissionFile } from '@/types/portal'
import { formatDateTime, getRelativeDeadline } from '@/utils/format'
import {
  formatAssignmentStatus,
  getAssignmentVariant,
} from '@/utils/badges'

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }

      reject(new Error(`Unable to prepare ${file.name} for upload.`))
    }

    reader.onerror = () => {
      reject(new Error(`Unable to prepare ${file.name} for upload.`))
    }

    reader.readAsDataURL(file)
  })
}

function AssignmentsSkeleton() {
  return (
    <>
      <div className="stats-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="skeleton--card" />
        ))}
      </div>
      <div className="content-grid content-grid--assignments">
        <Skeleton className="skeleton--panel" />
        <Skeleton className="skeleton--panel" />
      </div>
    </>
  )
}

export default function AssignmentsPage() {
  const queryClient = useQueryClient()
  const assignmentsQuery = useAssignmentsQuery()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [fileInputKey, setFileInputKey] = useState(0)
  const [submissionNote, setSubmissionNote] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const assignments = assignmentsQuery.data ?? []

  function resetSubmissionDraft() {
    setSelectedFiles([])
    setSubmissionNote('')
    setStatusMessage('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    setFileInputKey((current) => current + 1)
  }

  const submitMutation = useMutation({
    mutationFn: submitAssignment,
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: portalQueryKeys.assignments })
      resetSubmissionDraft()
      setStatusMessage('Assignment submitted successfully.')
      setSelectedAssignmentId(variables.assignmentId)
    },
    onError: (error) => {
      setStatusMessage(error instanceof Error ? error.message : 'Unable to submit assignment.')
    },
  })

  const selectedAssignment = useMemo(
    () =>
      assignments.find((assignment) => assignment.id === selectedAssignmentId) ??
      assignments[0],
    [assignments, selectedAssignmentId],
  )

  if (assignmentsQuery.isPending) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Homework"
          title="Homework"
          description="Teacher tasks, deadlines, files, and submission status."
        />
        <AssignmentsSkeleton />
      </div>
    )
  }

  if (assignmentsQuery.isError) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Homework"
          title="Homework"
          description="Teacher tasks, deadlines, files, and submission status."
        />
        <ErrorState
          title="Unable to load assignments"
          description="The homework feed is temporarily unavailable."
          onAction={() => {
            void assignmentsQuery.refetch()
          }}
        />
      </div>
    )
  }

  if (assignments.length === 0) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Homework"
          title="Homework"
          description="Teacher tasks, deadlines, files, and submission status."
        />
        <EmptyState
          title="No homework published"
          description="New homework will appear here after teachers post it."
        />
      </div>
    )
  }

  const submittedCount = assignments.filter((item) => item.status === 'submitted').length
  const pendingCount = assignments.filter((item) => item.status === 'pending').length
  const reviewedCount = assignments.filter((item) => item.status === 'reviewed').length
  const nextDeadline = [...assignments].sort(
    (left, right) =>
      new Date(left.deadline).getTime() - new Date(right.deadline).getTime(),
  )[0]

  function formatSelectedFileSize(bytes: number) {
    if (bytes >= 1024 * 1024) {
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    }

    return `${Math.max(bytes / 1024, 0.1).toFixed(1)} KB`
  }

  async function mapSelectedFiles(files: File[]): Promise<SubmissionFile[]> {
    return Promise.all(
      files.map(async (file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        size: formatSelectedFileSize(file.size),
        url: await readFileAsDataUrl(file),
      })),
    )
  }

  function mergeSelectedFiles(currentFiles: File[], nextFiles: File[]) {
    const mergedFiles = [...currentFiles]

    for (const nextFile of nextFiles) {
      const exists = mergedFiles.some(
        (currentFile) =>
          currentFile.name === nextFile.name &&
          currentFile.size === nextFile.size &&
          currentFile.lastModified === nextFile.lastModified,
      )

      if (!exists) {
        mergedFiles.push(nextFile)
      }
    }

    return mergedFiles
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedAssignment || selectedFiles.length === 0) {
      setStatusMessage('Attach at least one file before submitting.')
      return
    }

    if (selectedAssignment.submittedAt) {
      setStatusMessage('This assignment has already been submitted.')
      return
    }

    try {
      submitMutation.mutate({
        assignmentId: selectedAssignment.id,
        comment: submissionNote,
        files: await mapSelectedFiles(selectedFiles),
      })
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : 'Unable to prepare files for submission.',
      )
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Homework"
        title="Homework"
        description="Teacher tasks, deadlines, files, and submission status."
      />

      <div className="stats-grid">
        <MetricCard
          label="Pending"
          value={String(pendingCount)}
          helper="Awaiting submission"
          icon={Clock3}
        />
        <MetricCard
          label="Submitted"
          value={String(submittedCount)}
          helper="Awaiting review"
          icon={CheckCircle2}
        />
        <MetricCard
          label="Reviewed"
          value={String(reviewedCount)}
          helper="Checked by teachers"
          icon={NotebookText}
        />
        <MetricCard
          label="Next deadline"
          value={formatDateTime(nextDeadline.deadline)}
          helper={nextDeadline.subjectName}
          icon={FileUp}
        />
      </div>

      <div className="content-grid content-grid--assignments">
        <Card title="Homework list" description="Current tasks to complete">
          <div className="stack">
            {assignments.map((assignment) => (
              <button
                key={assignment.id}
                type="button"
                className={[
                  'selectable-card',
                  selectedAssignment?.id === assignment.id ? 'selectable-card--active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => {
                  if (selectedAssignment?.id !== assignment.id) {
                    resetSubmissionDraft()
                  }
                  setSelectedAssignmentId(assignment.id)
                }}
              >
                <div className="selectable-card__top">
                  <div>
                    <strong>{assignment.title}</strong>
                    <p>{assignment.subjectName}</p>
                  </div>
                  <Badge variant={getAssignmentVariant(assignment.status)}>
                    {formatAssignmentStatus(assignment.status)}
                  </Badge>
                </div>
                <div className="selectable-card__footer">
                  <span>{formatDateTime(assignment.deadline)}</span>
                  <strong>{getRelativeDeadline(assignment.deadline)}</strong>
                </div>
              </button>
            ))}
          </div>
        </Card>

        {selectedAssignment ? (
          <Card
            title={selectedAssignment.title}
            description={`${selectedAssignment.subjectName} • ${selectedAssignment.teacherName}`}
          >
            <div className="assignment-detail">
              <div className="assignment-detail__meta">
                <Badge variant={getAssignmentVariant(selectedAssignment.status)}>
                  {formatAssignmentStatus(selectedAssignment.status)}
                </Badge>
                <span>Deadline: {formatDateTime(selectedAssignment.deadline)}</span>
                <span>Max score: {selectedAssignment.maxScore}</span>
              </div>

              <p className="assignment-detail__description">{selectedAssignment.description}</p>

              <div className="attachment-list">
                {selectedAssignment.attachments.map((attachment) => (
                  <span key={attachment} className="attachment-chip">
                    {attachment}
                  </span>
                ))}
              </div>

              {selectedAssignment.submittedAt ? (
                <div className="stack stack--tight">
                  <p className="inline-note">
                    Submitted: {formatDateTime(selectedAssignment.submittedAt)}
                  </p>
                  {selectedAssignment.submissionComment ? (
                    <div className="assignment-review">
                      <strong>Student comment</strong>
                      <p>{selectedAssignment.submissionComment}</p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {selectedAssignment.submittedFiles && selectedAssignment.submittedFiles.length > 0 ? (
                <div className="stack stack--tight">
                  <strong>Submitted files</strong>
                  <ul className="selected-files">
                    {selectedAssignment.submittedFiles.map((file) => (
                      <li key={file.id}>
                        <span>{file.name}</span>
                        <strong>{file.size}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {selectedAssignment.status === 'reviewed' &&
              selectedAssignment.awardedScore !== undefined ? (
                <div className="assignment-review">
                  <strong>
                    Score: {selectedAssignment.awardedScore} / {selectedAssignment.maxScore}
                  </strong>
                  {selectedAssignment.reviewNote ? <p>{selectedAssignment.reviewNote}</p> : null}
                  {selectedAssignment.reviewedAt ? (
                    <span>Reviewed at {formatDateTime(selectedAssignment.reviewedAt)}</span>
                  ) : null}
                </div>
              ) : null}

              <form className="form-stack" onSubmit={handleSubmit}>
                <label className="form-field">
                  <span>Submission note</span>
                  <textarea
                    rows={4}
                    value={submissionNote}
                    onChange={(event) => setSubmissionNote(event.target.value)}
                    placeholder="Optional note for the instructor"
                    disabled={Boolean(selectedAssignment.submittedAt)}
                  />
                </label>

                <label className="upload-zone">
                  <input
                    key={fileInputKey}
                    ref={fileInputRef}
                    type="file"
                    multiple
                    disabled={Boolean(selectedAssignment.submittedAt)}
                    onChange={(event) => {
                      const nextFiles = Array.from(event.target.files ?? [])
                      setSelectedFiles((current) => mergeSelectedFiles(current, nextFiles))
                      if (event.target.value) {
                        setFileInputKey((current) => current + 1)
                      }
                    }}
                  />
                  <div>
                    <strong>Attach files</strong>
                    <span>
                      {selectedAssignment.submittedAt
                        ? 'Submission is locked after the first upload.'
                        : 'PDF, slides, archives, or source files'}
                    </span>
                  </div>
                </label>

                {selectedFiles.length > 0 ? (
                  <ul className="selected-files">
                    {selectedFiles.map((file) => (
                      <li key={`${file.name}-${file.size}`}>
                        <div className="selected-files__meta">
                          <span>{file.name}</span>
                          <strong>{formatSelectedFileSize(file.size)}</strong>
                        </div>
                        <button
                          type="button"
                          className="icon-button icon-button--danger"
                          onClick={() => {
                            setSelectedFiles((current) =>
                              current.filter(
                                (candidate) =>
                                  !(
                                    candidate.name === file.name &&
                                    candidate.size === file.size &&
                                    candidate.lastModified === file.lastModified
                                  ),
                              ),
                            )

                            if (fileInputRef.current) {
                              fileInputRef.current.value = ''
                            }
                            setFileInputKey((current) => current + 1)
                          }}
                          disabled={Boolean(selectedAssignment.submittedAt)}
                          aria-label={`Delete ${file.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {statusMessage ? <p className="inline-note">{statusMessage}</p> : null}

                <button
                  type="submit"
                  className="button"
                  disabled={submitMutation.isPending || Boolean(selectedAssignment.submittedAt)}
                >
                  {selectedAssignment.submittedAt ? 'Already submitted' : 'Submit assignment'}
                </button>
              </form>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  )
}
