'use client'

import { AlertTriangle, TrendingUp, Users, Star, XCircle, BarChart3, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatRelativeTime } from '@/lib/utils'

const insightConfig: Record<string, { icon: typeof TrendingUp; color: string }> = {
  UNRESPONDED: { icon: AlertTriangle, color: 'text-amber-400' },
  GROWTH_TREND: { icon: TrendingUp, color: 'text-emerald-400' },
  ENGAGEMENT_SPIKE: { icon: BarChart3, color: 'text-blue-400' },
  PURCHASE_SIGNAL: { icon: Star, color: 'text-amber-400' },
  CHURN_RISK: { icon: ShieldAlert, color: 'text-red-400' },
  SEGMENT_GROWTH: { icon: Users, color: 'text-indigo-400' },
  TOP_SUPPORTER: { icon: Star, color: 'text-amber-400' },
}

interface InsightCardProps {
  id: string
  type: string
  title: string
  description: string
  priority: number
  isRead: boolean
  createdAt: string
  onDismiss?: (id: string) => void
}

export function InsightCard({ id, type, title, description, priority, isRead, createdAt, onDismiss }: InsightCardProps) {
  const config = insightConfig[type] ?? { icon: TrendingUp, color: 'text-neutral-400' }
  const Icon = config.icon

  return (
    <div
      className={cn(
        'rounded-xl border border-neutral-800 bg-neutral-900/50 p-5 transition-colors',
        !isRead && 'border-l-2 border-l-indigo-500'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className={cn('mt-0.5', config.color)}>
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-medium">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-neutral-400">{description}</p>
            <p className="mt-2 text-xs text-neutral-500">{formatRelativeTime(createdAt)}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            onClick={() => onDismiss(id)}
            className="shrink-0 text-neutral-600 transition-colors hover:text-neutral-400"
          >
            <XCircle className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
