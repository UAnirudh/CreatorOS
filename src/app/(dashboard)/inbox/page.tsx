'use client'

import { useEffect, useState, useCallback } from 'react'
import { Header } from '@/components/layout/header'
import { InteractionItem } from '@/components/inbox/interaction-item'
import { ReplySuggestions } from '@/components/inbox/reply-suggestions'
import { PlatformIcon } from '@/components/ui/platform-icon'
import { TierBadge } from '@/components/audience/tier-badge'
import { formatDate } from '@/lib/utils'
import { Sparkles } from 'lucide-react'

interface Interaction {
  id: string
  content: string | null
  platform: string
  interactionType: string
  platformTimestamp: string
  isCreatorResponse: boolean
  audienceMember: {
    id: string
    displayName: string | null
    canonicalUsername: string | null
    totalInteractions: number
    relationshipScore?: { score: number; tier: string }
  }
}

interface ReplySuggestion {
  quickReply?: string
  detailedReply?: string
  personalizedReply?: string
}

export default function InboxPage() {
  const [interactions, setInteractions] = useState<Interaction[]>([])
  const [selected, setSelected] = useState<Interaction | null>(null)
  const [suggestions, setSuggestions] = useState<ReplySuggestion | null>(null)
  const [isSuggestLoading, setIsSuggestLoading] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unresponded'>('all')

  useEffect(() => {
    setIsLoading(true)
    fetch('/api/interactions?limit=50')
      .then((r) => r.json())
      .then((json) => setInteractions(json.data ?? []))
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  const handleSelect = useCallback((interaction: Interaction) => {
    setSelected(interaction)
    setSuggestions(null)
  }, [])

  const handleGenerateSuggestions = useCallback(async () => {
    if (!selected) return
    setIsSuggestLoading(true)
    try {
      const res = await fetch('/api/ai/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interactionId: selected.id }),
      })
      const json = await res.json()
      setSuggestions(json.data ?? json)
    } catch {
      // AI features require OpenAI key
    } finally {
      setIsSuggestLoading(false)
    }
  }, [selected])

  const filtered = filter === 'unresponded'
    ? interactions.filter((i) => !i.isCreatorResponse)
    : interactions

  return (
    <>
      <Header title="Inbox" description="All audience interactions" />
      <div className="flex h-[calc(100vh-3.5rem)]">
        <div className="w-96 shrink-0 overflow-y-auto border-r border-neutral-800">
          <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-neutral-800 bg-neutral-950 px-4 py-2">
            <button
              onClick={() => setFilter('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${filter === 'all' ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-200'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unresponded')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${filter === 'unresponded' ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-200'}`}
            >
              Needs Reply
            </button>
          </div>
          <div className="p-2">
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="mb-1 h-16 animate-pulse rounded-lg bg-neutral-900" />
                ))
              : filtered.map((interaction) => (
                  <InteractionItem
                    key={interaction.id}
                    id={interaction.id}
                    displayName={interaction.audienceMember.displayName ?? interaction.audienceMember.canonicalUsername ?? 'Unknown'}
                    content={interaction.content}
                    platform={interaction.platform}
                    platformTimestamp={interaction.platformTimestamp}
                    isCreatorResponse={interaction.isCreatorResponse}
                    isSelected={selected?.id === interaction.id}
                    onClick={() => handleSelect(interaction)}
                  />
                ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {selected ? (
            <div className="p-6">
              <div className="mb-6 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <PlatformIcon platform={selected.platform} className="h-5 w-5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold">
                        {selected.audienceMember.displayName ?? selected.audienceMember.canonicalUsername}
                      </h2>
                      {selected.audienceMember.relationshipScore && (
                        <TierBadge tier={selected.audienceMember.relationshipScore.tier} />
                      )}
                    </div>
                    <p className="text-xs text-neutral-400">
                      {selected.audienceMember.totalInteractions} total interactions
                    </p>
                  </div>
                </div>
                <span className="text-xs text-neutral-500">{formatDate(selected.platformTimestamp)}</span>
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-5">
                <p className="text-sm leading-relaxed text-neutral-200">
                  {selected.content ?? 'No content'}
                </p>
              </div>

              <div className="mt-6">
                {!suggestions && !isSuggestLoading ? (
                  <button
                    onClick={handleGenerateSuggestions}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800"
                  >
                    <Sparkles className="h-4 w-4 text-indigo-400" />
                    Generate Reply Suggestions
                  </button>
                ) : (
                  <ReplySuggestions
                    quickReply={suggestions?.quickReply}
                    detailedReply={suggestions?.detailedReply}
                    personalizedReply={suggestions?.personalizedReply}
                    isLoading={isSuggestLoading}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-neutral-500">Select an interaction to view details</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
