'use client'

import { formatRelativeTime } from '@/lib/utils'
import { PlatformIcon } from '@/components/ui/platform-icon'

interface ActivityItem {
  id: string
  displayName: string
  content: string | null
  platform: string
  platformTimestamp: string
}

interface ActivityFeedProps {
  items: ActivityItem[]
}

export function ActivityFeed({ items }: ActivityFeedProps) {
  if (items.length === 0) {
    return <p className="py-8 text-center text-sm text-neutral-500">No recent activity</p>
  }

  return (
    <div className="space-y-0">
      {items.map((item) => (
        <div key={item.id} className="flex items-start gap-3 border-b border-neutral-800/50 px-1 py-3 last:border-0">
          <PlatformIcon platform={item.platform} className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              <span className="font-medium">{item.displayName}</span>
              {item.content && (
                <span className="ml-1 text-neutral-400">
                  {item.content.length > 80 ? item.content.slice(0, 80) + '...' : item.content}
                </span>
              )}
            </p>
            <p className="mt-0.5 text-xs text-neutral-500">
              {formatRelativeTime(item.platformTimestamp)}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}
