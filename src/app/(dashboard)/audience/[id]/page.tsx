'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { TierBadge } from '@/components/audience/tier-badge'
import { RelationshipScore } from '@/components/audience/relationship-score'
import { PlatformIcon } from '@/components/ui/platform-icon'
import { formatDate, formatRelativeTime } from '@/lib/utils'
import { Brain, Calendar, MessageSquare, Users } from 'lucide-react'

interface AudienceMemberDetail {
  id: string
  displayName: string | null
  canonicalUsername: string | null
  totalInteractions: number
  firstSeenAt: string
  lastSeenAt: string
  platforms: string
  relationshipScore?: { score: number; tier: string }
  memories: Array<{ id: string; summary: string; interests: string[]; traits: string[] }>
  interactions: Array<{
    id: string
    content: string | null
    platform: string
    interactionType: string
    platformTimestamp: string
    isCreatorResponse: boolean
  }>
  tags: Array<{ tag: { id: string; name: string; color: string } }>
}

export default function AudienceMemberPage() {
  const params = useParams()
  const [member, setMember] = useState<AudienceMemberDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!params.id) return
    fetch(`/api/audience/${params.id}`)
      .then((r) => r.json())
      .then((json) => setMember(json.data ?? json))
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [params.id])

  if (isLoading) {
    return (
      <>
        <Header title="Loading..." />
        <div className="p-6">
          <div className="h-32 animate-pulse rounded-xl bg-neutral-800" />
        </div>
      </>
    )
  }

  if (!member) {
    return (
      <>
        <Header title="Not Found" />
        <div className="flex h-64 items-center justify-center">
          <p className="text-neutral-500">Audience member not found</p>
        </div>
      </>
    )
  }

  const name = member.displayName ?? member.canonicalUsername ?? 'Unknown'
  const memory = member.memories[0]

  return (
    <>
      <Header title={name} />
      <div className="p-6">
        <div className="mb-6 flex items-start justify-between rounded-xl border border-neutral-800 bg-neutral-900/50 p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-800">
              <Users className="h-6 w-6 text-neutral-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">{name}</h2>
                {member.relationshipScore && <TierBadge tier={member.relationshipScore.tier} />}
              </div>
              {member.canonicalUsername && member.displayName && (
                <p className="text-sm text-neutral-400">@{member.canonicalUsername}</p>
              )}
              <div className="mt-2 flex items-center gap-4 text-xs text-neutral-500">
                <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" />{member.totalInteractions} interactions</span>
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />First seen {formatDate(member.firstSeenAt)}</span>
              </div>
              {member.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {member.tags.map((t) => (
                    <span key={t.tag.id} className="rounded-full bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">
                      {t.tag.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          {member.relationshipScore && (
            <RelationshipScore score={member.relationshipScore.score} />
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Brain className="h-4 w-4 text-indigo-400" />
              AI Memory
            </h3>
            {memory ? (
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
                <p className="text-sm leading-relaxed text-neutral-300">{memory.summary}</p>
                {memory.interests.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1 text-xs font-medium text-neutral-500">Interests</p>
                    <div className="flex flex-wrap gap-1">
                      {memory.interests.map((i) => (
                        <span key={i} className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs text-indigo-300">{i}</span>
                      ))}
                    </div>
                  </div>
                )}
                {memory.traits.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1 text-xs font-medium text-neutral-500">Traits</p>
                    <div className="flex flex-wrap gap-1">
                      {memory.traits.map((t) => (
                        <span key={t} className="rounded-full bg-neutral-800 px-2 py-0.5 text-xs text-neutral-300">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4">
                <p className="text-sm text-neutral-500">No memory generated yet</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <h3 className="mb-3 text-sm font-semibold">Interaction Timeline</h3>
            <div className="space-y-2">
              {member.interactions.length === 0 ? (
                <p className="py-8 text-center text-sm text-neutral-500">No interactions yet</p>
              ) : (
                member.interactions.map((interaction) => (
                  <div key={interaction.id} className="flex items-start gap-3 rounded-lg border border-neutral-800 bg-neutral-900/50 p-4">
                    <PlatformIcon platform={interaction.platform} className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-neutral-400">{interaction.interactionType}</span>
                        {interaction.isCreatorResponse && (
                          <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-xs text-emerald-400">You replied</span>
                        )}
                      </div>
                      {interaction.content && (
                        <p className="mt-1 text-sm text-neutral-200">{interaction.content}</p>
                      )}
                      <p className="mt-1 text-xs text-neutral-500">{formatRelativeTime(interaction.platformTimestamp)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
