"use client"

import { IconAlertTriangle } from "@tabler/icons-react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { fmtCol, fmtDay, FIRM_UNTIL, isWeekend, TODAY } from "@/lib/dates"
import { loadRows, viewDays } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Place } from "../widget-frame"

const fmtH = (h: number) => `${Math.round(h * 10) / 10} h`

export function LoadGrid({
  data,
  spec,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "load" }>
  place?: Place
}) {
  const send = useShop((s) => s.send)
  const days = viewDays(data, spec.range, spec.window)
  let rows = loadRows(data, spec.groupBy, days)
  if (spec.rowIds)
    rows = spec.rowIds
      .map((id) => rows.find((r) => r.id === id)!)
      .filter(Boolean)
  const idle = rows.filter((r) => r.idle && r.id !== "unassigned")
  const shown = spec.showIdle ? rows : rows.filter((r) => !r.idle)

  if (!shown.length) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {idle.length
          ? `Nothing booked: ${idle.length} idle hidden.`
          : "Nothing booked."}
      </p>
    )
  }

  const colMin = spec.show === "percent" ? 44 : 84
  return (
    <div className="overflow-x-auto">
      <div
        className="grid min-w-[420px] gap-1.5"
        style={{
          gridTemplateColumns: `minmax(96px, max-content) repeat(${days.length}, minmax(${colMin}px, 1fr))`,
        }}
      >
        <div />
        {days.map((d) => (
          <div
            key={d}
            className={cn(
              "flex h-6 flex-col items-center justify-end text-xs",
              d === TODAY
                ? "font-medium text-foreground"
                : "text-muted-foreground"
            )}
          >
            {fmtCol(d)}
            {d > FIRM_UNTIL && <span className="text-[10px]">tentative</span>}
          </div>
        ))}
        {shown.map((row) => {
          const rowMax = Math.max(...row.cells.map((c) => c.booked), 1)
          return [
            <div
              key={`${row.id}-l`}
              className="flex h-8 items-center truncate pr-3 text-sm"
              title={row.label}
            >
              {row.label}
            </div>,
            ...row.cells.map((c) => {
              const cap = c.capacity
              const over = cap !== null && c.booked > cap
              const room =
                cap !== null ? Math.round((cap - c.booked) * 10) / 10 : 0
              const pct = cap ? Math.round((c.booked / cap) * 100) : 0
              let label: React.ReactNode
              if (cap === null) label = c.booked ? fmtH(c.booked) : ""
              else if (cap === 0 && !c.booked) label = ""
              else if (over)
                label = (
                  <span className="flex items-center gap-1 font-medium text-bad">
                    <IconAlertTriangle className="size-3" aria-hidden />
                    {fmtH(c.booked - cap)} over
                  </span>
                )
              else if (spec.show === "percent") label = `${pct}%`
              else label = room === 0 ? "full" : `+${fmtH(room)}`
              const fill =
                cap === null
                  ? c.booked / rowMax
                  : cap > 0 && !over
                    ? Math.min(1, c.booked / cap)
                    : 0
              const name =
                cap === 0
                  ? `${row.label}, ${fmtDay(c.day)}: closed${c.booked ? `, ${c.booked} hours booked` : ""}`
                  : cap === null
                    ? `${row.label}, ${fmtDay(c.day)}: ${c.booked} hours booked`
                    : `${row.label}, ${fmtDay(c.day)}: ${c.booked} of ${cap} hours, ${over ? `${fmtH(c.booked - cap)} over` : `${room} h free`}`
              const tip = `${row.label} · ${fmtCol(c.day)}: ${c.booked} h booked${cap !== null ? ` of ${cap} h` : ""}${isWeekend(c.day) ? " (weekend)" : ""}${c.day > FIRM_UNTIL ? " (tentative)" : ""}`
              return (
                <Tooltip key={`${row.id}-${c.day}`}>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label={name}
                        onClick={() =>
                          send(`What's on ${row.label} on ${fmtDay(c.day)}?`)
                        }
                        className={cn(
                          "relative flex h-8 items-center justify-center overflow-hidden rounded-md bg-muted/70 text-xs tabular transition-colors hover:bg-muted dark:bg-muted/50",
                          c.booked > 0
                            ? "text-foreground"
                            : "text-muted-foreground/70",
                          over && "bg-bad/10 hover:bg-bad/15 dark:bg-bad/15",
                          isWeekend(c.day) && "bg-muted/30",
                          c.day > FIRM_UNTIL && "pattern-hatch"
                        )}
                      >
                        {fill > 0 && (
                          <span
                            aria-hidden
                            className={cn(
                              "absolute inset-y-0 left-0",
                              cap === null
                                ? "bg-foreground/15"
                                : pct > 85
                                  ? "bg-warning/25"
                                  : "bg-scheduled/20"
                            )}
                            style={{ width: `${fill * 100}%` }}
                          />
                        )}
                        <span className="relative">{label}</span>
                      </button>
                    }
                  />
                  <TooltipContent>{tip}</TooltipContent>
                </Tooltip>
              )
            }),
          ]
        })}
      </div>
    </div>
  )
}
