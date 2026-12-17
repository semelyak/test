"use client"

// Quiet micro-glyphs for secondary stats (calm-ops-ui-v2). Copied from the v2 KPI bento.
import { cn } from "@/lib/utils"

/** Stick bars: thin rounded bars on a hairline, one optionally in the accent (Ron micro-glyph). */
export function Sticks({
  values,
  hi = [],
  label,
}: {
  values: number[]
  hi?: number[]
  label: string
}) {
  const max = Math.max(...values, 1)
  return (
    <span
      className="flex h-6 items-end gap-[3px]"
      role="img"
      aria-label={label}
    >
      {values.map((v, i) => (
        <span
          key={i}
          className={cn(
            "w-[3px] rounded-full",
            hi.includes(i) ? "bg-warning" : "bg-foreground/20"
          )}
          style={{ height: `${Math.max(12, (v / max) * 100)}%` }}
        />
      ))}
    </span>
  )
}

/** Tick ruler: an even row of ticks, for a value that is calm at zero. */
export function Ticks({ label }: { label: string }) {
  return (
    <span
      className="flex h-6 items-end gap-[5px]"
      role="img"
      aria-label={label}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          className={cn(
            "w-px rounded-full bg-foreground/20",
            i % 4 === 0 ? "h-3" : "h-2"
          )}
        />
      ))}
    </span>
  )
}

