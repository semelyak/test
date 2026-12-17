"use client"

import { addDays, TODAY } from "@/lib/dates"
import { kpis } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Place } from "../widget-frame"
import { SignatureCard } from "./signature"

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
  const lateMaterials = useShop(
    (s) => s.cards.filter((c) => !c.handled && c.type === "lateMaterial").length
  )
  const k = kpis(data, spec.range)
  // The signature moment lives on the board only: one luminous element per view.
  const signature = place === "board"
  const horizon = addDays(TODAY, 14)
  const dueSoon = Object.values(data.jobs).filter(
    (j) => j.due <= horizon
  ).length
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
  const stats = signature ? tiles.slice(1) : tiles
  const grid = (
    <div
      className={cn(
        "grid gap-x-6 gap-y-5",
        signature ? "grid-cols-3" : "grid-cols-2 @[640px]:grid-cols-4"
      )}
    >
      {stats.map((t) => {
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
              clickable && "hover:bg-muted/70 active:scale-[0.98]"
            )}
          >
            <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <span
                aria-hidden
                className={cn(
                  "size-1.5 rounded-full",
                  !on && "bg-muted-foreground/30",
                  on && t.tone === "bad" && "bg-bad",
                  on && t.tone === "warning" && "bg-warning"
                )}
              />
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
  if (!signature) return grid
  return (
    <div className="grid items-center gap-6 @[640px]:grid-cols-[minmax(280px,5fr)_7fr]">
      <SignatureCard
        value={k.atRisk}
        total={Math.max(dueSoon, k.atRisk)}
        hint={
          lateMaterials
            ? `${lateMaterials} held by late materials`
            : "Open them to plan around it"
        }
        interactive={k.atRisk > 0}
        onOpen={() => send("Show will miss date")}
      />
      {grid}
    </div>
  )
}
