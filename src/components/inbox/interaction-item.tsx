'use client'

import { formatRelativeTime } from '@/lib/utils'
import { PlatformIcon } from '@/components/ui/platform-icon'
import { cn } from '@/lib/utils'

interface InteractionItemProps {
  id: string
  displayName: string
  content: string | null
  platform: string
  platformTimestamp: string
  isCreatorResponse: boolean
  isSelected?: boolean
  onClick?: () => void
}

export function InteractionItem({
  displayName,
  content,
  platform,
  platformTimestamp,
  isCreatorResponse,
  isSelected,
  onClick,
}: InteractionItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors',
        isSelected ? 'bg-neutral-800' : 'hover:bg-neutral-900',
        !isCreatorResponse && 'border-l-2 border-l-indigo-500'
      )}
    >
      <PlatformIcon platform={platform} className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium">{displayName}</span>
          <span className="shrink-0 text-xs text-neutral-500">
            {formatRelativeTime(platformTimestamp)}
          </span>
        </div>
        {content && (
          <p className="mt-0.5 truncate text-sm text-neutral-400">
            {content}
          </p>
        )}
      </div>
    </button>
  )
}
