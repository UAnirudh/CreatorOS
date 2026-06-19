'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Brain, ArrowRight, ArrowLeft, Check } from 'lucide-react'
import { PlatformIcon } from '@/components/ui/platform-icon'

const platformOptions = [
  { key: 'YOUTUBE', label: 'YouTube' },
  { key: 'EMAIL', label: 'Email' },
  { key: 'TIKTOK', label: 'TikTok' },
  { key: 'INSTAGRAM', label: 'Instagram' },
  { key: 'X', label: 'X (Twitter)' },
  { key: 'DISCORD', label: 'Discord' },
]

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [creatorName, setCreatorName] = useState('')
  const [bio, setBio] = useState('')
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const togglePlatform = (key: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    )
  }

  const handleComplete = async () => {
    setIsSubmitting(true)
    // In production, this would update the creator profile
    setTimeout(() => {
      router.push('/dashboard')
    }, 1500)
  }

  const steps = [
    {
      title: 'What should we call you?',
      subtitle: 'This is how you will appear in CreatorOS',
      content: (
        <div className="mx-auto max-w-sm space-y-4">
          <div>
            <label className="mb-1.5 block text-sm text-neutral-300">Creator Name</label>
            <input
              type="text"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
              placeholder="Your name or brand"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-neutral-300">Bio (optional)</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
              placeholder="What do you create?"
            />
          </div>
        </div>
      ),
      canNext: creatorName.trim().length > 0,
    },
    {
      title: 'Where is your audience?',
      subtitle: 'Select the platforms where you engage with your audience',
      content: (
        <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
          {platformOptions.map((platform) => {
            const isSelected = selectedPlatforms.includes(platform.key)
            return (
              <button
                key={platform.key}
                onClick={() => togglePlatform(platform.key)}
                className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-neutral-700 bg-neutral-900 hover:border-neutral-600'
                }`}
              >
                <PlatformIcon platform={platform.key} className="h-5 w-5" />
                <span className="text-sm font-medium">{platform.label}</span>
                {isSelected && <Check className="ml-auto h-4 w-4 text-indigo-400" />}
              </button>
            )
          })}
        </div>
      ),
      canNext: selectedPlatforms.length > 0,
    },
    {
      title: 'Connect your accounts',
      subtitle: 'Link your platforms to start building your Audience Graph',
      content: (
        <div className="mx-auto max-w-sm space-y-3">
          {selectedPlatforms.map((key) => {
            const platform = platformOptions.find((p) => p.key === key)
            return (
              <div key={key} className="flex items-center justify-between rounded-lg border border-neutral-700 bg-neutral-900 p-4">
                <div className="flex items-center gap-3">
                  <PlatformIcon platform={key} className="h-5 w-5" />
                  <span className="text-sm font-medium">{platform?.label}</span>
                </div>
                <button className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500">
                  Connect
                </button>
              </div>
            )
          })}
          <p className="text-center text-xs text-neutral-500">
            You can connect accounts later from Settings
          </p>
        </div>
      ),
      canNext: true,
    },
    {
      title: 'You are all set!',
      subtitle: 'Your Audience Graph is ready to grow',
      content: (
        <div className="mx-auto max-w-sm text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600/20">
            <Check className="h-8 w-8 text-indigo-400" />
          </div>
          <p className="text-sm text-neutral-400">
            Every interaction will now build your audience memory. The more you use CreatorOS, the smarter it gets.
          </p>
        </div>
      ),
      canNext: true,
    },
  ]

  const currentStep = steps[step]
  const isLastStep = step === steps.length - 1

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-4">
      <div className="mb-8 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-600">
          <Brain className="h-4 w-4 text-white" />
        </div>
        <span className="text-sm font-semibold">CreatorOS</span>
      </div>

      <div className="mb-8 flex items-center gap-2">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`h-1 w-12 rounded-full transition-colors ${
              i <= step ? 'bg-indigo-500' : 'bg-neutral-800'
            }`}
          />
        ))}
      </div>

      <div className="w-full max-w-lg text-center">
        <h1 className="text-xl font-semibold">{currentStep.title}</h1>
        <p className="mt-2 text-sm text-neutral-400">{currentStep.subtitle}</p>
        <div className="mt-8">{currentStep.content}</div>
      </div>

      <div className="mt-10 flex items-center gap-3">
        {step > 0 && (
          <button
            onClick={() => setStep(step - 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        )}
        <button
          onClick={isLastStep ? handleComplete : () => setStep(step + 1)}
          disabled={!currentStep.canNext || isSubmitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
        >
          {isSubmitting ? 'Setting up...' : isLastStep ? 'Go to Dashboard' : 'Continue'}
          {!isLastStep && <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
    </div>
  )
}
