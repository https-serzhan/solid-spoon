import type { PropsWithChildren, ReactNode } from 'react'

interface CardProps extends PropsWithChildren {
  className?: string
  title?: string
  description?: string
  action?: ReactNode
  compact?: boolean
}

export function Card({
  className,
  title,
  description,
  action,
  compact = false,
  children,
}: CardProps) {
  return (
    <section
      className={['card', compact ? 'card--compact' : '', className].filter(Boolean).join(' ')}
    >
      {title || description || action ? (
        <header className="card__header">
          <div>
            {title ? <h2 className="card__title">{title}</h2> : null}
            {description ? <p className="card__description">{description}</p> : null}
          </div>
          {action ? <div className="card__action">{action}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  )
}
