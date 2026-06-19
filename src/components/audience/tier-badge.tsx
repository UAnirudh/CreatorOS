import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

const TIER_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  CASUAL_VIEWER: {
    bg: "bg-neutral-800",
    text: "text-neutral-300",
    label: "Casual",
  },
  ENGAGED_SUPPORTER: {
    bg: "bg-blue-950",
    text: "text-blue-400",
    label: "Engaged",
  },
  CORE_COMMUNITY: {
    bg: "bg-purple-950",
    text: "text-purple-400",
    label: "Core",
  },
  SUPERFAN: {
    bg: "bg-amber-950",
    text: "text-amber-400",
    label: "Superfan",
  },
}

type TierBadgeProps = {
  tier: string
  className?: string
  showFull?: boolean
}

export function TierBadge({ tier, className, showFull = false }: TierBadgeProps) {
  const style = TIER_STYLES[tier] ?? TIER_STYLES.CASUAL_VIEWER
  const FULL_LABELS: Record<string, string> = {
    CASUAL_VIEWER: "Casual Viewer",
    ENGAGED_SUPPORTER: "Engaged Supporter",
    CORE_COMMUNITY: "Core Community",
    SUPERFAN: "Superfan",
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        "border-0 text-[11px] font-medium tracking-wide uppercase",
        style.bg,
        style.text,
        className
      )}
    >
      {showFull ? FULL_LABELS[tier] ?? style.label : style.label}
    </Badge>
  )
}
