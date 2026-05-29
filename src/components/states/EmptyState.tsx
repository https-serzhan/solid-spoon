import { Inbox } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description: string
  className?: string
}

export function EmptyState({
  title,
  description,
  className,
}: EmptyStateProps) {
  return (
    <div className={['state-card', className].filter(Boolean).join(' ')}>
      <div className="state-card__icon">
        <Inbox size={20} />
      </div>
      <div>
        <h3 className="state-card__title">{title}</h3>
        <p className="state-card__description">{description}</p>
      </div>
    </div>
  )
}
