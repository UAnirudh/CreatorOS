'use client'

import { useEffect, useState, useCallback } from 'react'
import { Header } from '@/components/layout/header'
import { InsightCard } from '@/components/insights/insight-card'
import { Sparkles, RefreshCw } from 'lucide-react'

interface Insight {
  id: string
  type: string
  title: string
  description: string
  priority: number
  isRead: boolean
  createdAt: string
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insight[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)

  const fetchInsights = useCallback(() => {
    setIsLoading(true)
    fetch('/api/insights')
      .then((r) => r.json())
      .then((json) => setInsights(json.data ?? []))
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => { fetchInsights() }, [fetchInsights])

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      await fetch('/api/insights', { method: 'POST' })
      fetchInsights()
    } catch {
      // AI features require key
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDismiss = async (id: string) => {
    setInsights((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <>
      <Header title="Insights" description="AI-generated audience intelligence" />
      <div className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span className="text-sm text-neutral-400">{insights.length} insights</span>
          </div>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-300 transition-colors hover:bg-neutral-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            {isGenerating ? 'Generating...' : 'Generate Insights'}
          </button>
        </div>

        <div className="space-y-3">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl bg-neutral-800" />
              ))
            : insights.length === 0
              ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <Sparkles className="mb-3 h-8 w-8 text-neutral-600" />
                  <p className="text-sm text-neutral-500">No insights yet</p>
                  <p className="mt-1 text-xs text-neutral-600">Generate insights to get AI-powered recommendations</p>
                </div>
              )
              : insights.map((insight) => (
                <InsightCard key={insight.id} {...insight} onDismiss={handleDismiss} />
              ))}
        </div>
      </div>
    </>
  )
}
