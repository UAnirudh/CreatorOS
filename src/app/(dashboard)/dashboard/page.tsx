'use client'

import { useEffect, useState } from 'react'
import { Users, MessageSquare, AlertCircle, Star } from 'lucide-react'
import { Header } from '@/components/layout/header'
import { StatsCard } from '@/components/dashboard/stats-card'
import { ActivityFeed } from '@/components/dashboard/activity-feed'
import { AudienceCard } from '@/components/audience/audience-card'

interface DashboardData {
  totalAudience: number
  totalInteractions: number
  unreadInsights: number
  tierBreakdown: Array<{ tier: string; _count: { _all: number } }>
  recentInteractions: Array<{
    id: string
    content: string | null
    platform: string
    platformTimestamp: string
    audienceMember: { id: string; displayName: string | null; canonicalUsername: string | null; totalInteractions: number; lastSeenAt: string }
  }>
  platformBreakdown: Array<{ platform: string; _count: { _all: number } }>
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then((res) => res.json())
      .then((json) => setData(json.data ?? json))
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  const superfanCount = data?.tierBreakdown?.find((t) => t.tier === 'SUPERFAN')?._count._all ?? 0

  return (
    <>
      <Header title="Dashboard" description="Your audience at a glance" />
      <div className="p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard label="Total Audience" value={isLoading ? '—' : data?.totalAudience ?? 0} icon={Users} />
          <StatsCard label="Total Interactions" value={isLoading ? '—' : data?.totalInteractions ?? 0} icon={MessageSquare} />
          <StatsCard label="Unread Insights" value={isLoading ? '—' : data?.unreadInsights ?? 0} icon={AlertCircle} />
          <StatsCard label="Superfans" value={isLoading ? '—' : superfanCount} icon={Star} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-sm font-semibold">Recent Activity</h2>
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-neutral-800" />
                  ))}
                </div>
              ) : (
                <ActivityFeed
                  items={(data?.recentInteractions ?? []).map((i) => ({
                    id: i.id,
                    displayName: i.audienceMember.displayName ?? i.audienceMember.canonicalUsername ?? 'Unknown',
                    content: i.content,
                    platform: i.platform,
                    platformTimestamp: i.platformTimestamp,
                  }))}
                />
              )}
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-sm font-semibold">Top Supporters</h2>
            <div className="space-y-2">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-16 animate-pulse rounded-lg bg-neutral-800" />
                  ))
                : (data?.recentInteractions ?? [])
                    .map((i) => i.audienceMember)
                    .filter((m, idx, arr) => arr.findIndex((a) => a.id === m.id) === idx)
                    .slice(0, 5)
                    .map((member) => (
                      <AudienceCard
                        key={member.id}
                        id={member.id}
                        displayName={member.displayName}
                        canonicalUsername={member.canonicalUsername}
                        totalInteractions={member.totalInteractions}
                        lastSeenAt={member.lastSeenAt}
                      />
                    ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
