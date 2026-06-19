'use client'

import { useState } from 'react'
import { Search } from 'lucide-react'
import { Header } from '@/components/layout/header'
import { AudienceCard } from '@/components/audience/audience-card'
import { useDebounce } from '@/hooks/use-debounce'
import { useAudience } from '@/hooks/use-audience'

const tiers = ['ALL', 'SUPERFAN', 'CORE_COMMUNITY', 'ENGAGED_SUPPORTER', 'CASUAL_VIEWER'] as const

export default function AudiencePage() {
  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState<string>('ALL')
  const debouncedSearch = useDebounce(search, 300)

  const { members, loading, meta, setPage } = useAudience({
    filters: {
      tier: tierFilter === 'ALL' ? undefined : tierFilter,
      sortBy: 'totalInteractions',
      sortOrder: 'desc',
    },
  })

  const total = meta?.total ?? 0
  const page = meta?.page ?? 1

  const [searchResults, setSearchResults] = useState<typeof members>([])
  const [isSearching, setIsSearching] = useState(false)

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }
    setIsSearching(true)
    try {
      const res = await fetch(`/api/audience/search?q=${encodeURIComponent(query)}`)
      const json = await res.json()
      setSearchResults(json.data ?? [])
    } catch {
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  const displayMembers = debouncedSearch ? searchResults : members
  const displayLoading = debouncedSearch ? isSearching : loading

  return (
    <>
      <Header title="Audience" description={`${total} people in your audience`} />
      <div className="p-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                handleSearch(e.target.value)
              }}
              placeholder="Search audience..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex gap-1">
            {tiers.map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  tierFilter === tier ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-500 hover:text-neutral-300'
                }`}
              >
                {tier === 'ALL' ? 'All' : tier.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {displayLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-neutral-800" />
              ))
            : displayMembers.map((member) => (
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

        {!debouncedSearch && total > 20 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs text-neutral-400 disabled:opacity-30"
            >
              Previous
            </button>
            <span className="text-xs text-neutral-500">
              Page {page} of {Math.ceil(total / 20)}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= Math.ceil(total / 20)}
              className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs text-neutral-400 disabled:opacity-30"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </>
  )
}
