import { MessageSquareText, Send, Users } from 'lucide-react'
import { useMemo, useState } from 'react'

import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { MetricCard } from '@/components/ui/MetricCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { useMessagesQuery } from '@/services/usePortalQueries'
import type { Message } from '@/types/portal'
import { formatDateTime } from '@/utils/format'
import {
  formatMessageChannelType,
  getMessageChannelVariant,
} from '@/utils/badges'

function MessagesSkeleton() {
  return (
    <>
      <div className="stats-grid">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="skeleton--card" />
        ))}
      </div>
      <div className="content-grid content-grid--messages">
        <Skeleton className="skeleton--panel" />
        <Skeleton className="skeleton--panel" />
      </div>
    </>
  )
}

export default function MessagesPage() {
  const messagesQuery = useMessagesQuery()
  const [localMessages, setLocalMessages] = useState<Message[]>([])
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const selectedChannel = useMemo(
    () =>
      messagesQuery.data?.channels.find((channel) => channel.id === selectedChannelId) ??
      messagesQuery.data?.channels[0],
    [messagesQuery.data, selectedChannelId],
  )

  const threadMessages = useMemo(
    () =>
      [...(messagesQuery.data?.messages ?? []), ...localMessages]
        .filter((message) => message.channelId === selectedChannel?.id)
        .sort(
          (left, right) =>
            new Date(left.sentAt).getTime() - new Date(right.sentAt).getTime(),
        ),
    [localMessages, messagesQuery.data?.messages, selectedChannel?.id],
  )

  if (messagesQuery.isPending) {
    return (
      <div className="page">
        <PageHeader
          title="Messages"
          description="Direct teacher messaging, group chat, and admin updates."
        />
        <MessagesSkeleton />
      </div>
    )
  }

  if (messagesQuery.isError) {
    return (
      <div className="page">
        <PageHeader
          title="Messages"
          description="Direct teacher messaging, group chat, and admin updates."
        />
        <ErrorState
          title="Unable to load messages"
          description="Conversation data is temporarily unavailable."
          onAction={() => {
            void messagesQuery.refetch()
          }}
        />
      </div>
    )
  }

  if (!messagesQuery.data || messagesQuery.data.channels.length === 0) {
    return (
      <div className="page">
        <PageHeader
          title="Messages"
          description="Direct teacher messaging, group chat, and admin updates."
        />
        <EmptyState
          title="No conversations available"
          description="Messages will appear here once a channel is active."
        />
      </div>
    )
  }

  const unreadCount = messagesQuery.data.channels.reduce(
    (sum, channel) => sum + channel.unreadCount,
    0,
  )

  function handleSendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedChannel || !draft.trim() || selectedChannel.type === 'announcement') {
      return
    }

    const newMessage: Message = {
      id: `local-${Date.now()}`,
      channelId: selectedChannel.id,
      senderName: 'Aruzhan Sarsenova',
      senderRole: 'student',
      content: draft.trim(),
      sentAt: new Date().toISOString(),
      isOwn: true,
    }

    setLocalMessages((currentMessages) => [
      ...currentMessages,
      newMessage,
    ])
    setDraft('')
  }

  return (
    <div className="page">
      <PageHeader
        title="Messages"
        description="Direct teacher messaging, group chat, and admin updates."
      />

      <div className="stats-grid">
        <MetricCard
          label="Channels"
          value={String(messagesQuery.data.channels.length)}
          helper="Active communication spaces"
          icon={Users}
        />
        <MetricCard
          label="Unread"
          value={String(unreadCount)}
          helper="Pending items across channels"
          icon={MessageSquareText}
        />
        <MetricCard
          label="Teacher thread"
          value={
            messagesQuery.data.channels.find((channel) => channel.type === 'teacher')?.title ??
            'Not linked'
          }
          helper="Primary instructor conversation"
          icon={Send}
        />
      </div>

      <div className="content-grid content-grid--messages">
        <Card title="Channels" description="Teacher, group, and admin threads">
          <div className="stack">
            {messagesQuery.data.channels.map((channel) => (
              <button
                key={channel.id}
                type="button"
                className={[
                  'selectable-card',
                  selectedChannel?.id === channel.id ? 'selectable-card--active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => setSelectedChannelId(channel.id)}
              >
                <div className="selectable-card__top">
                  <div>
                    <strong>{channel.title}</strong>
                    <p>{channel.description}</p>
                  </div>
                  <Badge variant={getMessageChannelVariant(channel.type)}>
                    {formatMessageChannelType(channel.type)}
                  </Badge>
                </div>
                <div className="selectable-card__footer">
                  <span>{channel.participants.join(' • ')}</span>
                  {channel.unreadCount > 0 ? <strong>{channel.unreadCount} unread</strong> : null}
                </div>
              </button>
            ))}
          </div>
        </Card>

        {selectedChannel ? (
          <Card
            title={selectedChannel.title}
            description={selectedChannel.description}
            action={
              <Badge variant={getMessageChannelVariant(selectedChannel.type)}>
                {formatMessageChannelType(selectedChannel.type)}
              </Badge>
            }
          >
            <div className="message-thread">
              <div className="message-thread__list">
                {threadMessages.map((message) => (
                  <article
                    key={message.id}
                    className={[
                      'message-bubble',
                      message.isOwn ? 'message-bubble--own' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="message-bubble__meta">
                      <strong>{message.senderName}</strong>
                      <span>{formatDateTime(message.sentAt)}</span>
                    </div>
                    <p>{message.content}</p>
                  </article>
                ))}
              </div>

              {selectedChannel.type === 'announcement' ? (
                <div className="card-placeholder">
                  <span>Replies are disabled for administrative messages.</span>
                </div>
              ) : (
                <form className="message-composer" onSubmit={handleSendMessage}>
                  <label className="form-field">
                    <span>New message</span>
                    <textarea
                      rows={4}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder="Write your message"
                    />
                  </label>
                  <button type="submit" className="button">
                    <Send size={16} />
                    Send message
                  </button>
                </form>
              )}
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  )
}
