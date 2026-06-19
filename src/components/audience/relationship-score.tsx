import { cn } from "@/lib/utils"

type RelationshipScoreProps = {
  score: number
  size?: "sm" | "md" | "lg"
  className?: string
}

function getScoreColor(score: number): string {
  if (score >= 80) return "text-amber-400"
  if (score >= 55) return "text-purple-400"
  if (score >= 25) return "text-blue-400"
  return "text-neutral-400"
}

function getTrackColor(score: number): string {
  if (score >= 80) return "stroke-amber-400/20"
  if (score >= 55) return "stroke-purple-400/20"
  if (score >= 25) return "stroke-blue-400/20"
  return "stroke-neutral-400/20"
}

function getStrokeColor(score: number): string {
  if (score >= 80) return "stroke-amber-400"
  if (score >= 55) return "stroke-purple-400"
  if (score >= 25) return "stroke-blue-400"
  return "stroke-neutral-400"
}

const SIZES = {
  sm: { dimension: 32, strokeWidth: 3, fontSize: "text-[10px]" },
  md: { dimension: 48, strokeWidth: 3.5, fontSize: "text-xs" },
  lg: { dimension: 64, strokeWidth: 4, fontSize: "text-sm" },
}

export function RelationshipScore({
  score,
  size = "md",
  className,
}: RelationshipScoreProps) {
  const config = SIZES[size]
  const radius = (config.dimension - config.strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: config.dimension, height: config.dimension }}
    >
      <svg
        width={config.dimension}
        height={config.dimension}
        className="-rotate-90"
      >
        <circle
          cx={config.dimension / 2}
          cy={config.dimension / 2}
          r={radius}
          fill="none"
          strokeWidth={config.strokeWidth}
          className={getTrackColor(score)}
        />
        <circle
          cx={config.dimension / 2}
          cy={config.dimension / 2}
          r={radius}
          fill="none"
          strokeWidth={config.strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={cn(getStrokeColor(score), "transition-all duration-500")}
        />
      </svg>
      <span
        className={cn(
          "absolute font-mono font-medium",
          config.fontSize,
          getScoreColor(score)
        )}
      >
        {score}
      </span>
    </div>
  )
}
