'use client'

import Link from 'next/link'
import { formatRelativeTime } from '@/lib/utils'
import { TierBadge } from './tier-badge'
import { Users } from 'lucide-react'

interface AudienceCardProps {
  id: string
  displayName: string | null
  canonicalUsername: string | null
  totalInteractions: number
  lastSeenAt: string
  tier?: string
  score?: number
}

export function AudienceCard({
  id,
  displayName,
  canonicalUsername,
  totalInteractions,
  lastSeenAt,
  tier,
  score,
}: AudienceCardProps) {
  return (
    <Link
      href={`/audience/${id}`}
      className="flex items-center gap-4 rounded-lg border border-neutral-800 bg-neutral-900/50 p-4 transition-colors hover:border-neutral-700"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800">
        <Users className="h-4 w-4 text-neutral-400" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{displayName ?? canonicalUsername ?? 'Unknown'}</span>
          {tier && <TierBadge tier={tier} />}
        </div>
        <div className="mt-0.5 flex items-center gap-3 text-xs text-neutral-500">
          <span>{totalInteractions} interactions</span>
          <span>Last seen {formatRelativeTime(lastSeenAt)}</span>
        </div>
      </div>
      {score !== undefined && (
        <div className="text-right">
          <span className="font-mono text-lg font-bold text-indigo-400">{score}</span>
          <p className="text-xs text-neutral-500">score</p>
        </div>
      )}
    </Link>
  )
}
