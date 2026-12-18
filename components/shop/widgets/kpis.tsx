"use client"

import { addDays, TODAY } from "@/lib/dates"
import { isScheduled, kpis } from "@/lib/shop"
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

  const stationsWithUnscheduled = data.workCentres.filter((w) =>
    Object.values(data.ops).some(
      (o) => o.station === w.id && !isScheduled(o) && o.state !== "done"
    )
  ).length

  const tiles: {
    label: string
    value: number
    tone: Tone
    hint: string
    ask: string
  }[] = [
    {
      label: "Will miss date",
      value: k.atRisk,
      tone: "bad",
      hint: k.atRisk ? "Needs action" : "All clear",
      ask: "Show will miss date",
    },
    {
      label: "Overloaded days",
      value: k.overDays,
      tone: "warning",
      hint: `${k.booked} of ${k.capacity} h booked`,
      ask: "Show overloaded days",
    },
    {
      label: "Unscheduled ops",
      value: k.unscheduled,
      tone: "warning",
      hint: `across ${stationsWithUnscheduled} stations`,
      ask: "Show unscheduled ops",
    },
    {
      label: "Over budget",
      value: k.overBudget,
      tone: "bad",
      hint: k.overBudget ? "Needs action" : "All clear",
      ask: "Show over budget",
    },
  ]

  const stats = signature ? tiles.slice(1) : tiles
  const grid = (
    <div
      className={cn(
        signature
          ? "grid h-full grid-cols-1 gap-1 @[380px]:grid-cols-3"
          : "grid grid-cols-2 gap-x-6 gap-y-5 @[640px]:grid-cols-4"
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
              "flex flex-col items-start text-left transition-[background-color,transform] duration-150 ease-out",
              // Beside the hero, each stat fills its share of the card: the hover sits
              // 8px in from every edge, with a radius that follows the card's (22 − 8).
              signature
                ? "h-full justify-center rounded-[14px] px-4 py-4"
                : "-m-2 rounded-xl p-2",
              clickable && "hover:bg-foreground/[0.04] active:scale-[0.98]"
            )}
          >
            {/* Label, number, one hint. A dot only when the number needs a look. */}
            <span className="flex items-center gap-1.5 text-[13px] whitespace-nowrap text-muted-foreground">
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
            <span className="mt-1.5 text-xs whitespace-nowrap text-muted-foreground">
              {t.hint}
            </span>
          </button>
        )
      })}
    </div>
  )
  if (!signature) return grid
  return (
    <div className="grid gap-4 @[640px]:grid-cols-[minmax(272px,4fr)_8fr]">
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
      <div className="@container rounded-[22px] bg-card p-2 shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:shadow-none">
        {grid}
      </div>
    </div>
  )
}
