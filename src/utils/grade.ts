import type { Grade, Subject } from '@/types/portal'

const LETTER_POINTS: Record<string, number> = {
  'A': 4,
  'A-': 3.67,
  'B+': 3.33,
  'B': 3,
  'B-': 2.67,
  'C+': 2.33,
  'C': 2,
  'C-': 1.67,
  'D+': 1.33,
  'D': 1,
  F: 0,
}

export function calculateGpa(grades: Grade[], subjects: Subject[]) {
  const subjectMap = new Map(subjects.map((subject) => [subject.id, subject]))
  const totals = grades.reduce(
    (accumulator, grade) => {
      const credits = subjectMap.get(grade.subjectId)?.credits ?? 0
      const points = LETTER_POINTS[grade.letter] ?? 0

      accumulator.credits += credits
      accumulator.weightedPoints += points * credits

      return accumulator
    },
    { credits: 0, weightedPoints: 0 },
  )

  if (totals.credits === 0) {
    return 0
  }

  return Number((totals.weightedPoints / totals.credits).toFixed(2))
}

export function calculateAverageGrade(grades: Grade[]) {
  if (grades.length === 0) {
    return 0
  }

  const total = grades.reduce((sum, grade) => sum + grade.total, 0)

  return Number((total / grades.length).toFixed(1))
}

export function getGradeTone(score: number) {
  if (score >= 90) {
    return 'success'
  }

  if (score >= 75) {
    return 'info'
  }

  if (score >= 60) {
    return 'warning'
  }

  return 'danger'
}
