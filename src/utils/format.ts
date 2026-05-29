const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const LONG_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})

export function formatDate(value: string) {
  return DATE_FORMATTER.format(new Date(value))
}

export function formatLongDate(value: string) {
  return LONG_DATE_FORMATTER.format(new Date(value))
}

export function formatDateTime(value: string) {
  return DATE_TIME_FORMATTER.format(new Date(value))
}

export function formatPercentage(value: number) {
  return `${value.toFixed(1)}%`
}

export function getRelativeDeadline(value: string) {
  const deadline = new Date(value).getTime()
  const now = Date.now()
  const difference = deadline - now
  const hours = Math.round(difference / (1000 * 60 * 60))
  const days = Math.round(difference / (1000 * 60 * 60 * 24))

  if (hours < 0) {
    return `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} overdue`
  }

  if (hours < 24) {
    return `Due in ${hours}h`
  }

  return `Due in ${days} day${days === 1 ? '' : 's'}`
}
