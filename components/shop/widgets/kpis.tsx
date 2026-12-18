"use client"

import { kpis } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Place } from "../widget-frame"

type Tone = "bad" | "warning"

export function KpiTiles({
  data,
  spec,
  place,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "kpis" }>
  place: Place
}) {
  const send = useShop((s) => s.send)
  const k = kpis(data, spec.range)
  const tiles: {
    label: string
    value: number
    tone: Tone
    hint?: string
    ask: string
  }[] = [
    {
      label: "Will miss date",
      value: k.atRisk,
      tone: "bad",
      ask: "Show will miss date",
    },
    {
      label: "Overloaded days",
      value: k.overDays,
      tone: "warning",
      hint: `${k.booked} h booked of ${k.capacity} h`,
      ask: "Show overloaded days",
    },
    {
      label: "Unscheduled ops",
      value: k.unscheduled,
      tone: "warning",
      ask: "Show unscheduled ops",
    },
    {
      label: "Over budget",
      value: k.overBudget,
      tone: "bad",
      ask: "Show over budget",
    },
  ]
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-5 @[640px]:grid-cols-4">
      {tiles.map((t) => {
        const on = t.value > 0
        const clickable = on && place !== "card"
        return (
          <button
            key={t.label}
            type="button"
            disabled={!clickable}
            onClick={() => send(t.ask)}
            className={cn(
              "-m-2 flex flex-col items-start rounded-xl p-2 text-left transition-colors duration-150",
              clickable && "hover:bg-foreground/[0.04] active:scale-[0.98]"
            )}
          >
            <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              {/* A dot only when the number needs a look. */}
              {on && (
                <span
                  aria-hidden
                  className={cn(
                    "size-1.5 rounded-full",
                    t.tone === "bad" ? "bg-bad" : "bg-warning"
                  )}
                />
              )}
              {t.label}
            </span>
            <span
              className={cn(
                "mt-1 font-heading text-[32px] leading-9 font-medium tracking-tight tabular",
                on && t.tone === "bad" ? "text-bad" : "text-foreground",
                !on && "text-muted-foreground/60"
              )}
            >
              {t.value}
            </span>
            <span className="text-xs text-muted-foreground">
              {t.hint ??
                (on
                  ? t.tone === "bad"
                    ? "Needs action"
                    : "Worth a look"
                  : "All clear")}
            </span>
          </button>
        )
      })}
    </div>
  )
}
