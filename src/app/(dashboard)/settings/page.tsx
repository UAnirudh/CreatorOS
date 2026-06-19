'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/layout/header'
import { PlatformIcon } from '@/components/ui/platform-icon'

const platforms = [
  { key: 'YOUTUBE', label: 'YouTube', available: true },
  { key: 'EMAIL', label: 'Email', available: true },
  { key: 'TIKTOK', label: 'TikTok', available: false },
  { key: 'INSTAGRAM', label: 'Instagram', available: false },
  { key: 'X', label: 'X (Twitter)', available: false },
  { key: 'DISCORD', label: 'Discord', available: false },
]

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'platforms' | 'notifications'>('profile')
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')

  useEffect(() => {
    // Load profile data
  }, [])

  return (
    <>
      <Header title="Settings" />
      <div className="p-6">
        <div className="mb-6 flex gap-1 border-b border-neutral-800">
          {(['profile', 'platforms', 'notifications'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'border-indigo-500 text-neutral-100'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {activeTab === 'profile' && (
          <div className="max-w-lg space-y-4">
            <div>
              <label className="mb-1.5 block text-sm text-neutral-300">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-neutral-300">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500">
              Save Changes
            </button>
          </div>
        )}

        {activeTab === 'platforms' && (
          <div className="max-w-lg space-y-3">
            {platforms.map((platform) => (
              <div key={platform.key} className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900/50 p-4">
                <div className="flex items-center gap-3">
                  <PlatformIcon platform={platform.key} className="h-5 w-5" />
                  <div>
                    <p className="text-sm font-medium">{platform.label}</p>
                    <p className="text-xs text-neutral-500">{platform.available ? 'Available' : 'Coming soon'}</p>
                  </div>
                </div>
                <button
                  disabled={!platform.available}
                  className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-300 transition-colors hover:bg-neutral-800 disabled:opacity-30"
                >
                  Connect
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="max-w-lg">
            <p className="text-sm text-neutral-400">Notification preferences will be available soon.</p>
          </div>
        )}
      </div>
    </>
  )
}
