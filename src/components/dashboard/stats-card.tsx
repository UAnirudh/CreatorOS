'use client'

import { type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatsCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  trend?: string
  trendUp?: boolean
}

export function StatsCard({ label, value, icon: Icon, trend, trendUp }: StatsCardProps) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-neutral-400">{label}</span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-800">
          <Icon className="h-4 w-4 text-neutral-400" />
        </div>
      </div>
      <div className="mt-3">
        <span className="text-2xl font-bold tracking-tight">{value}</span>
        {trend && (
          <span className={cn('ml-2 text-xs', trendUp ? 'text-emerald-400' : 'text-neutral-500')}>
            {trend}
          </span>
        )}
      </div>
    </div>
  )
}
