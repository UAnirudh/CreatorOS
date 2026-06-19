'use client'

import { useState } from 'react'
import { Copy, Check, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ReplySuggestionsProps {
  quickReply?: string
  detailedReply?: string
  personalizedReply?: string
  isLoading?: boolean
  onUse?: (reply: string) => void
}

const tabs = [
  { key: 'quick', label: 'Quick' },
  { key: 'detailed', label: 'Detailed' },
  { key: 'personalized', label: 'Personal' },
] as const

export function ReplySuggestions({
  quickReply,
  detailedReply,
  personalizedReply,
  isLoading,
  onUse,
}: ReplySuggestionsProps) {
  const [activeTab, setActiveTab] = useState<'quick' | 'detailed' | 'personalized'>('quick')
  const [copied, setCopied] = useState(false)

  const replies = { quick: quickReply, detailed: detailedReply, personalized: personalizedReply }
  const currentReply = replies[activeTab]

  const handleCopy = async () => {
    if (!currentReply) return
    await navigator.clipboard.writeText(currentReply)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/50">
      <div className="flex items-center gap-2 border-b border-neutral-800 px-4 py-2.5">
        <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
        <span className="text-xs font-medium text-neutral-300">AI Suggestions</span>
      </div>
      <div className="flex border-b border-neutral-800">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'flex-1 py-2 text-xs font-medium transition-colors',
              activeTab === tab.key
                ? 'border-b border-indigo-500 text-indigo-400'
                : 'text-neutral-500 hover:text-neutral-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="p-4">
        {isLoading ? (
          <div className="space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-neutral-800" />
            <div className="h-3 w-3/4 animate-pulse rounded bg-neutral-800" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-neutral-800" />
          </div>
        ) : currentReply ? (
          <>
            <p className="text-sm leading-relaxed text-neutral-300">{currentReply}</p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-200"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              {onUse && (
                <button
                  onClick={() => onUse(currentReply)}
                  className="inline-flex items-center rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
                >
                  Use Reply
                </button>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-neutral-500">No suggestion available</p>
        )}
      </div>
    </div>
  )
}
