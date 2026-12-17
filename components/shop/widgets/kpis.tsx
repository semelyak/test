"use client"

import { addDays, fmtCol, isWeekend, TODAY } from "@/lib/dates"
import { bookedOn, isScheduled, kpis, viewDays } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Place } from "../widget-frame"
import { SignatureCard } from "./signature"

type Tone = "bad" | "warning"

/** Stick bars: thin rounded bars on a hairline, one optionally in the accent (Ron micro-glyph). */
function Sticks({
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
function Ticks({ label }: { label: string }) {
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

  // Glyph data
  const days = viewDays(data, spec.range).filter((d) => !isWeekend(d))
  const dayLoad = days.map((d) => bookedOn(data, d, () => true))
  const overloadedDays = days
    .map((d, i) =>
      data.workCentres.some(
        (w) => bookedOn(data, d, (o) => o.station === w.id) > w.capacity
      )
        ? i
        : -1
    )
    .filter((i) => i >= 0)
  const unschedByStation = data.workCentres.map(
    (w) =>
      Object.values(data.ops).filter(
        (o) => o.station === w.id && !isScheduled(o) && o.state !== "done"
      ).length
  )

  const tiles: {
    label: string
    value: number
    tone: Tone
    hint: string
    ask: string
    glyph: React.ReactNode
  }[] = [
    {
      label: "Will miss date",
      value: k.atRisk,
      tone: "bad",
      hint: k.atRisk ? "Needs action" : "All clear",
      ask: "Show will miss date",
      glyph: null,
    },
    {
      label: "Overloaded days",
      value: k.overDays,
      tone: "warning",
      hint: `${k.booked} of ${k.capacity} h booked`,
      ask: "Show overloaded days",
      glyph: (
        <Sticks
          values={dayLoad}
          hi={overloadedDays}
          label={`Hours booked per day: ${days.map((d, i) => `${fmtCol(d)} ${dayLoad[i]} h`).join(", ")}`}
        />
      ),
    },
    {
      label: "Unscheduled ops",
      value: k.unscheduled,
      tone: "warning",
      hint: `across ${unschedByStation.filter(Boolean).length} stations`,
      ask: "Show unscheduled ops",
      glyph: (
        <Sticks
          values={unschedByStation}
          label={`Unscheduled by station: ${data.workCentres.map((w, i) => `${w.name} ${unschedByStation[i]}`).join(", ")}`}
        />
      ),
    },
    {
      label: "Over budget",
      value: k.overBudget,
      tone: "bad",
      hint: k.overBudget ? "Needs action" : "All clear",
      ask: "Show over budget",
      glyph: <Ticks label="No operations over budget" />,
    },
  ]

  const stats = signature ? tiles.slice(1) : tiles
  const grid = (
    <div
      className={cn(
        "grid gap-x-6 gap-y-5",
        signature
          ? "grid-cols-1 @[380px]:grid-cols-3"
          : "grid-cols-2 @[640px]:grid-cols-4"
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
              "-m-2 flex flex-col items-start rounded-xl p-2 text-left transition-[background-color,transform] duration-150 ease-out",
              clickable && "hover:bg-foreground/[0.04] active:scale-[0.98]"
            )}
          >
            <span className="flex items-center gap-1.5 text-[13px] whitespace-nowrap text-muted-foreground">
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
            {signature && t.glyph && <span className="mt-2">{t.glyph}</span>}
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
    <div className="grid gap-3 @[640px]:grid-cols-[minmax(272px,4fr)_8fr]">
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
      <div className="@container flex items-center rounded-[22px] bg-card px-6 py-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:shadow-none">
        <div className="w-full">{grid}</div>
      </div>
    </div>
  )
}
