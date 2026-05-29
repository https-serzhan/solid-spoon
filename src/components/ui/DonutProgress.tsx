interface DonutProgressProps {
  value: number
  size?: number
  strokeWidth?: number
  label: string
  caption: string
}

export function DonutProgress({
  value,
  size = 188,
  strokeWidth = 14,
  label,
  caption,
}: DonutProgressProps) {
  const normalized = Math.max(0, Math.min(value, 100))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (normalized / 100) * circumference

  return (
    <div className="donut-progress" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          className="donut-progress__track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <circle
          className="donut-progress__value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="donut-progress__content">
        <span className="donut-progress__label">{label}</span>
        <strong className="donut-progress__value-text">{normalized.toFixed(1)}%</strong>
        <span className="donut-progress__caption">{caption}</span>
      </div>
    </div>
  )
}
