interface ProgressBarProps {
  value: number
  max?: number
  tone?: 'accent' | 'success' | 'warning' | 'danger'
}

export function ProgressBar({
  value,
  max = 100,
  tone = 'accent',
}: ProgressBarProps) {
  const normalizedValue = Math.max(0, Math.min((value / max) * 100, 100))

  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={Math.round(normalizedValue)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className={`progress__bar progress__bar--${tone}`} style={{ width: `${normalizedValue}%` }} />
    </div>
  )
}
