'use client'

import {
  Mail,
  MessageCircle,
  Globe,
  Video,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

const PLATFORM_CONFIG: Record<
  string,
  { icon: LucideIcon; color: string; label: string }
> = {
  YOUTUBE: { icon: Video, color: "text-red-500", label: "YouTube" },
  EMAIL: { icon: Mail, color: "text-blue-400", label: "Email" },
  TWITTER: { icon: Globe, color: "text-sky-400", label: "Twitter" },
  X: { icon: Globe, color: "text-sky-400", label: "X (Twitter)" },
  INSTAGRAM: { icon: Globe, color: "text-pink-500", label: "Instagram" },
  TIKTOK: { icon: Globe, color: "text-neutral-200", label: "TikTok" },
  DISCORD: { icon: MessageCircle, color: "text-violet-400", label: "Discord" },
  LINKEDIN: { icon: Globe, color: "text-blue-500", label: "LinkedIn" },
}

const DEFAULT_CONFIG = { icon: Globe, color: "text-neutral-400", label: "Other" }

type PlatformIconProps = {
  platform: string
  className?: string
  size?: number
  showLabel?: boolean
}

export function PlatformIcon({
  platform,
  className,
  size = 16,
  showLabel = false,
}: PlatformIconProps) {
  const config = PLATFORM_CONFIG[platform.toUpperCase()] ?? DEFAULT_CONFIG
  const Icon = config.icon

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Icon size={size} className={config.color} />
      {showLabel && (
        <span className="text-xs text-neutral-400">{config.label}</span>
      )}
    </span>
  )
}

export function getPlatformLabel(platform: string): string {
  return (
    PLATFORM_CONFIG[platform.toUpperCase()]?.label ?? platform
  )
}
