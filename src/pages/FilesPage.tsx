import { FileText, FolderOpen, Presentation, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { useFilesQuery } from '@/services/usePortalQueries'
import type { FileCategory } from '@/types/portal'
import { formatDateTime } from '@/utils/format'
import { formatFileCategory, getFileVariant } from '@/utils/badges'

function FilesSkeleton() {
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

const fileFilters: Array<{ label: string; value: FileCategory | 'all' }> = [
  { label: 'All materials', value: 'all' },
  { label: 'Lesson notes', value: 'lecture' },
  { label: 'Presentations', value: 'presentation' },
  { label: 'Worksheets', value: 'practical' },
  { label: 'Lab sets', value: 'lab' },
]

export default function FilesPage() {
  const filesQuery = useFilesQuery()
  const [activeFilter, setActiveFilter] = useState<FileCategory | 'all'>('all')

  const filteredFiles = useMemo(
    () =>
      filesQuery.data?.filter((item) =>
        activeFilter === 'all' ? true : item.category === activeFilter,
      ) ?? [],
    [activeFilter, filesQuery.data],
  )

  if (filesQuery.isPending) {
    return (
      <div className="page">
        <PageHeader
          title="Materials"
          description="Lesson notes, worksheets, presentations, and teacher handouts."
        />
        <FilesSkeleton />
      </div>
    )
  }

  if (filesQuery.isError) {
    return (
      <div className="page">
        <PageHeader
          title="Materials"
          description="Lesson notes, worksheets, presentations, and teacher handouts."
        />
        <ErrorState
          title="Unable to load files"
          description="The materials library is temporarily unavailable."
          onAction={() => {
            void filesQuery.refetch()
          }}
        />
      </div>
    )
  }

  if (!filesQuery.data || filesQuery.data.length === 0) {
    return (
      <div className="page">
        <PageHeader
          title="Materials"
          description="Lesson notes, worksheets, presentations, and teacher handouts."
        />
        <EmptyState
          title="No materials available"
          description="Teacher materials will appear here once they are uploaded."
        />
      </div>
    )
  }

  const lectureCount = filesQuery.data.filter((item) => item.category === 'lecture').length
  const presentationCount = filesQuery.data.filter(
    (item) => item.category === 'presentation',
  ).length
  const practicalCount = filesQuery.data.filter(
    (item) => item.category === 'practical' || item.category === 'lab',
  ).length

  return (
    <div className="page">
      <PageHeader
        title="Materials"
        description="Lesson notes, worksheets, presentations, and teacher handouts."
      />

      <div className="stats-grid">
        <MetricCard
          label="Total materials"
          value={String(filesQuery.data.length)}
          helper="Available for this term"
          icon={FolderOpen}
        />
        <MetricCard
          label="Lesson notes"
          value={String(lectureCount)}
          helper="Teacher explanations and reading"
          icon={FileText}
        />
        <MetricCard
          label="Presentations"
          value={String(presentationCount)}
          helper="Slides for revision"
          icon={Presentation}
        />
        <MetricCard
          label="Worksheets"
          value={String(practicalCount)}
          helper="Practice sheets and lab packs"
          icon={Wrench}
        />
      </div>

      <Card title="Materials library" description="Filter by format or teacher material type">
        <div className="filter-row">
          {fileFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={[
                'filter-chip',
                activeFilter === filter.value ? 'filter-chip--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {filteredFiles.length === 0 ? (
          <EmptyState
            title="No files for this filter"
            description="Try another category to view available resources."
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {filteredFiles.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="table-primary">
                        <strong>{item.title}</strong>
                        <span>Ready to open or download</span>
                      </div>
                    </td>
                    <td>{item.subjectName}</td>
                    <td>
                      <Badge variant={getFileVariant(item.category)}>
                        {formatFileCategory(item.category)}
                      </Badge>
                    </td>
                    <td>{item.type}</td>
                    <td>{item.size}</td>
                    <td>{formatDateTime(item.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
