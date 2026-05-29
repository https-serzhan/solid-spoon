import type { ScheduleItem, Weekday } from '@/types/portal'

export const WEEKDAYS: Weekday[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

const weekdayIndexes = new Map(WEEKDAYS.map((day, index) => [day, index]))

function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

export function sortScheduleItems(items: ScheduleItem[]) {
  return [...items].sort((left, right) => {
    const dayDifference =
      (weekdayIndexes.get(left.day) ?? 0) - (weekdayIndexes.get(right.day) ?? 0)

    if (dayDifference !== 0) {
      return dayDifference
    }

    return timeToMinutes(left.startTime) - timeToMinutes(right.startTime)
  })
}

export function getUpcomingLessons(items: ScheduleItem[], count = 4) {
  const now = new Date()
  const currentDay = now.getDay()
  const currentWeekdayIndex = currentDay === 0 ? 6 : currentDay - 1
  const currentMinutes = now.getHours() * 60 + now.getMinutes()

  return [...items]
    .map((item) => {
      const itemDayIndex = weekdayIndexes.get(item.day) ?? 0
      const dayOffset = (itemDayIndex - currentWeekdayIndex + 7) % 7
      const startMinutes = timeToMinutes(item.startTime)
      const startsLaterToday = dayOffset === 0 ? startMinutes >= currentMinutes : true

      return {
        item,
        sortKey:
          (startsLaterToday ? dayOffset : dayOffset + 7) * 24 * 60 + startMinutes,
      }
    })
    .sort((left, right) => left.sortKey - right.sortKey)
    .slice(0, count)
    .map(({ item }) => item)
}

export function getBusiestDay(items: ScheduleItem[]) {
  const counts = items.reduce<Record<Weekday, number>>(
    (accumulator, item) => {
      accumulator[item.day] += 1
      return accumulator
    },
    {
      Monday: 0,
      Tuesday: 0,
      Wednesday: 0,
      Thursday: 0,
      Friday: 0,
      Saturday: 0,
    },
  )

  return Object.entries(counts).sort((left, right) => right[1] - left[1])[0]?.[0]
}
