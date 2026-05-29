import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'

import { ErrorState } from '@/components/states/ErrorState'

interface DataStateProps<TData> {
  query: UseQueryResult<TData, Error>
  loadingFallback: ReactNode
  emptyFallback?: ReactNode
  isEmpty?: (data: TData) => boolean
  errorTitle?: string
  children: (data: TData) => ReactNode
}

export function DataState<TData>({
  query,
  loadingFallback,
  emptyFallback,
  isEmpty,
  errorTitle = 'Unable to load data',
  children,
}: DataStateProps<TData>) {
  if (query.isPending) {
    return <>{loadingFallback}</>
  }

  if (query.isError) {
    return (
      <ErrorState
        title={errorTitle}
        description={query.error.message || 'Please try again.'}
        onAction={() => {
          void query.refetch()
        }}
      />
    )
  }

  const data = query.data

  if (data === undefined || (isEmpty ? isEmpty(data) : false)) {
    return <>{emptyFallback ?? null}</>
  }

  return <>{children(data)}</>
}
