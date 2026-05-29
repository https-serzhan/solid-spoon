import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Building2,
  Camera,
  IdCard,
  Mail,
  MapPin,
  Phone,
  UserRoundCheck,
  Users,
} from 'lucide-react'

import { EmptyState } from '@/components/states/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { DataState } from '@/components/ui/DataState'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { portalQueryKeys } from '@/services/queryKeys'
import { updateStudentAvatar } from '@/services/portalService'
import { useStudentProfileQuery } from '@/services/usePortalQueries'
import { prepareAvatarForStorage } from '@/utils/avatar'

function ProfileSkeleton() {
  return (
    <>
      <div className="content-grid content-grid--two">
        <Skeleton className="skeleton--panel" />
        <Skeleton className="skeleton--panel" />
      </div>
      <div className="stats-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="skeleton--card" />
        ))}
      </div>
    </>
  )
}

export default function ProfilePage() {
  const queryClient = useQueryClient()
  const studentQuery = useStudentProfileQuery()
  const avatarMutation = useMutation({
    mutationFn: updateStudentAvatar,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: portalQueryKeys.student }),
        queryClient.invalidateQueries({ queryKey: portalQueryKeys.students }),
      ])
    },
  })

  async function handleAvatarChange(file: File | null) {
    if (!file) {
      return
    }

    try {
      const avatarUrl = await prepareAvatarForStorage(file)
      await avatarMutation.mutateAsync({ avatarUrl })
    } catch {
      // The mutation state already exposes the relevant error to the UI.
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="My Profile"
        description="Identity details, contact data, and the current student record."
      />

      <DataState
        query={studentQuery}
        loadingFallback={<ProfileSkeleton />}
        emptyFallback={
          <EmptyState
            title="Profile unavailable"
            description="Student information is not available yet."
          />
        }
      >
        {(student) => (
          <>
            <div className="content-grid content-grid--two">
              <Card className="profile-summary-card">
                <div className="profile-summary">
                  <div className="profile-avatar-editor">
                    <Avatar src={student.avatarUrl} name={student.fullName} size="lg" />
                    <label className="button button--ghost profile-avatar-editor__button">
                      <Camera size={16} />
                      Change photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          void handleAvatarChange(event.target.files?.[0] ?? null)
                          event.target.value = ''
                        }}
                        disabled={avatarMutation.isPending}
                      />
                    </label>
                  </div>
                  <div>
                    <div className="stack stack--tight">
                      <Badge variant="accent">{student.department}</Badge>
                      <h2 className="profile-summary__name">{student.fullName}</h2>
                      <p className="profile-summary__meta">
                        Class {student.group} • Grade {student.year}
                      </p>
                    </div>
                    <div className="profile-summary__tags">
                      <Badge variant="neutral">{student.studentId}</Badge>
                      <Badge variant="info">{student.campus}</Badge>
                    </div>
                  </div>
                </div>
                {avatarMutation.isError ? (
                  <p className="inline-note">
                    {avatarMutation.error instanceof Error
                      ? avatarMutation.error.message
                      : 'Unable to update the photo.'}
                  </p>
                ) : null}
              </Card>

              <Card title="Contact information" description="School contact record">
                <dl className="detail-list">
                  <div className="detail-list__item">
                    <dt>
                      <Mail size={16} />
                      Email
                    </dt>
                    <dd>{student.contact.email}</dd>
                  </div>
                  <div className="detail-list__item">
                    <dt>
                      <Phone size={16} />
                      Phone
                    </dt>
                    <dd>{student.contact.phone}</dd>
                  </div>
                  <div className="detail-list__item">
                    <dt>
                      <MapPin size={16} />
                      Address
                    </dt>
                    <dd>{student.contact.address}</dd>
                  </div>
                  <div className="detail-list__item">
                    <dt>
                      <Users size={16} />
                      Emergency contact
                    </dt>
                    <dd>{student.contact.emergencyContact}</dd>
                  </div>
                </dl>
              </Card>
            </div>

            <div className="stats-grid">
              <MetricCard
                label="Student ID"
                value={student.studentId}
                helper="School record number"
                icon={IdCard}
              />
              <MetricCard
                label="Class"
                value={student.group}
                helper="Registered class section"
                icon={Users}
              />
              <MetricCard
                label="Class teacher"
                value={student.mentor}
                helper="Homeroom teacher"
                icon={UserRoundCheck}
              />
              <MetricCard
                label="Shift"
                value={student.campus}
                helper="Current school schedule"
                icon={Building2}
              />
            </div>
          </>
        )}
      </DataState>
    </div>
  )
}
