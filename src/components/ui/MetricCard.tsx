import type { LucideIcon } from 'lucide-react'

import { Card } from '@/components/ui/Card'

interface MetricCardProps {
  label: string
  value: string
  helper: string
  icon: LucideIcon
}

export function MetricCard({ label, value, helper, icon: Icon }: MetricCardProps) {
  return (
    <Card compact className="metric-card">
      <div className="metric-card__icon">
        <Icon size={18} />
      </div>
      <div>
        <p className="metric-card__label">{label}</p>
        <p className="metric-card__value">{value}</p>
        <p className="metric-card__helper">{helper}</p>
      </div>
    </Card>
  )
}
