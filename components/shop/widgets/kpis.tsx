"use client"

import { IconClock, IconAlertTriangle } from "@tabler/icons-react"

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
    <div className="grid grid-cols-2 gap-2 @[640px]:grid-cols-4">
      {tiles.map((t) => {
        const on = t.value > 0
        const Icon = t.tone === "bad" ? IconAlertTriangle : IconClock
        const clickable = on && place !== "card"
        return (
          <button
            key={t.label}
            type="button"
            disabled={!clickable}
            onClick={() => send(t.ask)}
            className={cn(
              "flex min-h-20 flex-col items-start justify-center rounded-[10px] border bg-background px-2.5 py-2 text-left transition-colors",
              clickable && "hover:bg-secondary"
            )}
          >
            <span
              className={cn(
                "flex items-center gap-1.5 text-xl leading-7 font-semibold tabular",
                on && t.tone === "bad" && "text-bad",
                on && t.tone === "warning" && "text-warning"
              )}
            >
              {on && <Icon className="size-4" aria-hidden />}
              {t.value}
            </span>
            <span className="text-sm leading-5">{t.label}</span>
            {t.hint && (
              <span className="text-xs leading-4 text-muted-foreground">
                {t.hint}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
