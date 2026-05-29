import { Skeleton } from '@/components/ui/Skeleton'

export function RouteLoader() {
  return (
    <div className="page page--loader">
      <div className="page-header">
        <div className="page-header__content">
          <Skeleton className="skeleton--title" />
          <Skeleton className="skeleton--text" />
        </div>
      </div>
      <div className="stats-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="skeleton--card" />
        ))}
      </div>
      <div className="content-grid content-grid--two">
        <Skeleton className="skeleton--panel" />
        <Skeleton className="skeleton--panel" />
      </div>
    </div>
  )
}
