import { RotateCcw, TriangleAlert } from 'lucide-react'

interface ErrorStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export function ErrorState({
  title,
  description,
  actionLabel = 'Retry',
  onAction,
  className,
}: ErrorStateProps) {
  return (
    <div className={['state-card state-card--error', className].filter(Boolean).join(' ')}>
      <div className="state-card__icon">
        <TriangleAlert size={20} />
      </div>
      <div className="state-card__body">
        <h3 className="state-card__title">{title}</h3>
        <p className="state-card__description">{description}</p>
      </div>
      {onAction ? (
        <button type="button" className="button button--ghost" onClick={onAction}>
          <RotateCcw size={16} />
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}
