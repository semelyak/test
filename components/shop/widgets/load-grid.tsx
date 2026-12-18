"use client"

import {
  IconAlertTriangle,
  IconArrowDown,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import { useEffect, useRef, useState } from "react"
import type * as React from "react"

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

const r1 = (h: number) => Math.round(h * 10) / 10
const fmtH = (h: number) => `${r1(h)} h`
/** At or above this share of capacity a day counts as nearly full. */
const TIGHT = 0.85

/*
 * The answer sits next to the question: each name, then its week total, both pinned
 * on the left while the days scroll sideways beside them. Pinned cells paint the
 * surface over the grid gap; the totals column casts a soft edge shadow only while
 * days are scrolled under it.
 */
const NAME_W = 132
const GAP = 6
const PIN_L =
  "sticky left-0 z-10 bg-(--grid-bg) shadow-[6px_0_0_var(--grid-bg)]"
const PIN_R =
  "sticky left-[138px] z-10 bg-(--grid-bg) pr-3 shadow-[6px_0_0_var(--grid-bg)] group-data-[more-left]/lg:shadow-[6px_0_0_var(--grid-bg),14px_0_12px_-10px_rgb(0_0_0/0.16)]"

/** Which sides of a horizontal scroller still have content out of view. */
function useScrollEdges() {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const left = el.scrollLeft > 1
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setEdges((e) =>
        e.left === left && e.right === right ? e : { left, right }
      )
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    el.addEventListener("scroll", measure, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener("scroll", measure)
    }
  }, [])
  return { ref, edges }
}

type Row = ReturnType<typeof loadRows>[number]
type Cell = Row["cells"][number]

/** Free and over hours for a capped row across the shown days. */
function weekOf(row: Row) {
  let free = 0
  let over = 0
  let booked = 0
  let cap = 0
  for (const c of row.cells) {
    booked += c.booked
    if (c.capacity === null) continue
    cap += c.capacity
    free += Math.max(0, c.capacity - c.booked)
    over += Math.max(0, c.booked - c.capacity)
  }
  return { free: r1(free), over: r1(over), booked: r1(booked), cap }
}

/**
 * The cell's state drives everything: free time is the quiet default, booked time
 * is neutral ink, and colour is spent only where a planner has to act.
 */
function cellState(c: Cell) {
  const cap = c.capacity
  if (cap === null) return c.booked > 0 ? "load" : "empty"
  if (cap === 0) return c.booked > 0 ? "over" : "off"
  if (c.booked > cap) return "over"
  if (c.booked === 0) return "free"
  return c.booked / cap >= TIGHT ? "tight" : "part"
}

export function LoadGrid({
  data,
  spec,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "load" }>
  /** Where it's drawn; the framed grid looks the same everywhere. */
  place?: Place
}) {
  const send = useShop((s) => s.send)
  const { ref: scroller, edges } = useScrollEdges()
  const [byFree, setByFree] = useState(false)
  const [query, setQuery] = useState("")
  const days = viewDays(data, spec.range, spec.window)
  let rows = loadRows(data, spec.groupBy, days)
  if (spec.rowIds)
    rows = spec.rowIds
      .map((id) => rows.find((r) => r.id === id)!)
      .filter(Boolean)
  const idle = rows.filter((r) => r.idle && r.id !== "unassigned")
  const visible = spec.showIdle ? rows : rows.filter((r) => !r.idle)
  // Unassigned work isn't a person with room: it's work waiting for an owner, so it
  // leads the grid instead of trailing it.
  const q = query.trim().toLowerCase()
  // While filtering, only matching people show; unassigned work steps aside.
  const unassigned = q ? undefined : visible.find((r) => r.id === "unassigned")
  let people = visible.filter(
    (r) => r.id !== "unassigned" && (!q || r.label.toLowerCase().includes(q))
  )
  if (byFree)
    people = [...people].sort(
      (a, b) =>
        weekOf(b).free - weekOf(a).free || weekOf(a).over - weekOf(b).over
    )
  const capped = people.some((r) => r.capped)

  if (!visible.length) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {idle.length
          ? `Nothing booked: ${idle.length} idle hidden.`
          : "Nothing booked."}
      </p>
    )
  }

  const percent = spec.show === "percent"
  // A full working week reads as "Week"; shorter or longer windows are just a total.
  const totalLabel = days.length === 5 ? "Week" : "Total"
  const colMin = percent ? 52 : 84
  const ask = (row: Row, c: Cell) =>
    send(`What's on ${row.label} on ${fmtDay(c.day)}?`)

  return (
    // Framed like the Gantt: one rounded hairline around the grid, a header band on top.
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div
        ref={scroller}
        data-more-left={edges.left || undefined}
        data-more-right={edges.right || undefined}
        className="group/lg overflow-x-auto overscroll-x-contain px-3 pt-2 pb-3"
        // Pinned columns cover what scrolls under them with the surface they sit on.
        style={
          {
            "--grid-bg": "var(--card)",
          } as React.CSSProperties
        }
      >
        <div
          className="grid min-w-[460px] gap-y-1.5"
          style={{
            gridTemplateColumns: `${NAME_W}px 92px repeat(${days.length}, minmax(${colMin}px, 1fr))`,
            columnGap: GAP,
          }}
        >
          {/* Header */}
          {/* The empty corner above the names holds a quick filter. */}
          <label
            className={cn(
              "flex h-6 items-center gap-1 self-end text-xs text-muted-foreground",
              PIN_L
            )}
          >
            <IconSearch className="size-3.5 shrink-0" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
              placeholder="Filter people"
              aria-label="Filter people"
              className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear filter"
                onClick={() => setQuery("")}
                className="rounded-sm hover:text-foreground"
              >
                <IconX className="size-3.5" aria-hidden />
              </button>
            )}
          </label>
          <div className={cn("flex h-6 items-end justify-end", PIN_R)}>
            {capped ? (
              <button
                type="button"
                onClick={() => setByFree((v) => !v)}
                aria-pressed={byFree}
                title={byFree ? "Back to the usual order" : "Most free first"}
                className={cn(
                  "flex items-center gap-0.5 rounded pl-1 text-xs outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
                  byFree
                    ? "font-medium text-foreground"
                    : "text-muted-foreground"
                )}
              >
                {totalLabel}
                <IconArrowDown
                  aria-hidden
                  className={cn(
                    "size-3 transition-opacity duration-150",
                    byFree ? "opacity-100" : "opacity-40"
                  )}
                />
              </button>
            ) : (
              <span className="text-xs text-muted-foreground">
                {totalLabel}
              </span>
            )}
          </div>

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
          {/* The header band ends on a hairline that runs to the frame's edges. */}
          <div
            aria-hidden
            className="col-span-full -mx-3 mt-1 mb-1.5 h-px bg-foreground/[0.08]"
          />

          {unassigned && (
            <>
              <UnassignedRow row={unassigned} onAsk={ask} />
              <div
                aria-hidden
                className="col-span-full my-1 h-px bg-foreground/[0.06]"
              />
            </>
          )}

          {q && !people.length && (
            <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
              No one matches “{query.trim()}”.{" "}
              <button
                type="button"
                className="text-foreground underline underline-offset-2"
                onClick={() => setQuery("")}
              >
                Clear the filter
              </button>
            </p>
          )}
          {people.map((row) => (
            <PersonRow key={row.id} row={row} percent={percent} onAsk={ask} />
          ))}
        </div>
      </div>
    </div>
  )
}

function RowLabel({
  children,
  title,
  rowId,
}: {
  children: React.ReactNode
  title: string
  /** The row's id: when it's a person, hovering picks out their bars on the Gantt. */
  rowId?: string
}) {
  const isPerson = useShop(
    (s) => rowId === "unassigned" || s.data.people.some((p) => p.id === rowId)
  )
  const setFocusPerson = useShop((s) => s.setFocusPerson)
  return (
    <div
      className={cn("flex h-8 min-w-0 items-center gap-2 pr-3 text-sm", PIN_L)}
      title={title}
      onPointerEnter={() => isPerson && rowId && setFocusPerson(rowId)}
      onPointerLeave={() => isPerson && setFocusPerson(null)}
    >
      {children}
    </div>
  )
}

const cellBase =
  "relative flex h-8 items-center justify-center overflow-hidden rounded-md text-xs tabular outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50"

function PersonRow({
  row,
  percent,
  onAsk,
}: {
  row: Row
  percent: boolean
  onAsk: (row: Row, c: Cell) => void
}) {
  const wk = weekOf(row)
  const rowMax = Math.max(...row.cells.map((c) => c.booked), 1)
  return (
    <>
      <RowLabel title={row.label} rowId={row.id}>
        <span className="truncate">{row.label}</span>
      </RowLabel>
      <WeekCell wk={wk} capped={row.capped} percent={percent} />
      {row.cells.map((c) => {
        const state = cellState(c)
        const cap = c.capacity
        const free = cap !== null ? r1(Math.max(0, cap - c.booked)) : 0
        const overBy = cap !== null ? r1(c.booked - cap) : 0
        const pct = cap ? Math.round((c.booked / cap) * 100) : 0
        const weekend = isWeekend(c.day)

        let label: React.ReactNode = null
        if (state === "over")
          label = (
            <span className="flex items-center gap-1 font-medium">
              <IconAlertTriangle className="size-3 text-bad" aria-hidden />
              {percent && cap ? `${pct}%` : `${fmtH(overBy)} over`}
            </span>
          )
        else if (state === "off") label = weekend ? "" : "Off"
        else if (state === "load" || state === "empty")
          label = c.booked ? fmtH(c.booked) : ""
        // A fully free day stays blank: the Week column already says how much is
        // free, so only days with something booked carry a number.
        else if (state === "free") label = ""
        else if (percent) label = `${pct}%`
        else if (state === "tight")
          label = (
            <span className="font-medium">
              {free === 0 ? "Full" : `${fmtH(free)} left`}
            </span>
          )
        else label = `${fmtH(free)} free`

        // Booked share of the day: neutral ink, amber when tight, red (full) when over.
        const fill =
          state === "over"
            ? 1
            : state === "part" || state === "tight"
              ? c.booked / (cap || 1)
              : state === "load"
                ? c.booked / rowMax
                : 0

        const name =
          state === "off"
            ? `${row.label}, ${fmtDay(c.day)}: ${weekend ? "weekend" : "off"}`
            : cap === null
              ? `${row.label}, ${fmtDay(c.day)}: ${fmtH(c.booked)} booked`
              : `${row.label}, ${fmtDay(c.day)}: ${fmtH(c.booked)} of ${fmtH(cap)} booked, ${
                  state === "over"
                    ? `${fmtH(overBy)} over`
                    : `${fmtH(free)} free`
                }`
        const tip = `${row.label} · ${fmtCol(c.day)}: ${fmtH(c.booked)} booked${
          cap ? ` of ${fmtH(cap)}` : ""
        }${weekend ? " (weekend)" : state === "off" ? " (off)" : ""}${
          c.day > FIRM_UNTIL ? " (tentative)" : ""
        }`

        return (
          <Tooltip key={c.day}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={name}
                  onClick={() => onAsk(row, c)}
                  className={cn(
                    cellBase,
                    // Free and off days stay out of the way: an outline, not a pill. Tints are
                    // relative to the ink, so cells read on the white board and on grey chat cards.
                    state === "free" || state === "off" || state === "empty"
                      ? "text-muted-foreground ring-1 ring-foreground/[0.07] ring-inset hover:bg-foreground/[0.04]"
                      : "bg-foreground/[0.05] text-foreground hover:bg-foreground/[0.08] dark:bg-foreground/[0.08]",
                    state === "off" && "text-muted-foreground/80",
                    c.day > FIRM_UNTIL && "pattern-hatch"
                  )}
                >
                  {fill > 0 && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-y-0 left-0",
                        state === "over"
                          ? "bg-bad/20 dark:bg-bad/25"
                          : state === "tight"
                            ? "bg-warning/35"
                            : "bg-foreground/[0.1] dark:bg-foreground/[0.14]"
                      )}
                      style={{ width: `${Math.min(1, fill) * 100}%` }}
                    />
                  )}
                  <span className="relative">{label}</span>
                </button>
              }
            />
            <TooltipContent>{tip}</TooltipContent>
          </Tooltip>
        )
      })}
    </>
  )
}

/** The week at a glance: free hours to hand out, or what's over. */
function WeekCell({
  wk,
  capped,
  percent,
}: {
  wk: ReturnType<typeof weekOf>
  capped: boolean
  percent: boolean
}) {
  if (!capped)
    return (
      <div
        className={cn(
          "flex h-8 items-center justify-end text-xs text-muted-foreground tabular",
          PIN_R
        )}
      >
        {wk.booked ? fmtH(wk.booked) : ""}
      </div>
    )
  return (
    <div
      className={cn(
        "flex h-8 flex-col items-end justify-center gap-1 tabular",
        PIN_R
      )}
    >
      <span
        className={cn(
          "text-xs leading-none",
          wk.free === 0
            ? "text-muted-foreground"
            : "font-medium text-foreground"
        )}
      >
        {percent
          ? `${wk.cap ? Math.round((wk.booked / wk.cap) * 100) : 0}%`
          : `${fmtH(wk.free)} free`}
      </span>
      {wk.over > 0 && (
        <span className="flex items-center gap-0.5 text-[11px] leading-none text-foreground/80">
          <IconAlertTriangle className="size-2.5 text-bad" aria-hidden />
          {fmtH(wk.over)} over
        </span>
      )}
    </div>
  )
}

/** Work with no owner yet: hours per day as chips, and the total to hand out. */
function UnassignedRow({
  row,
  onAsk,
}: {
  row: Row
  onAsk: (row: Row, c: Cell) => void
}) {
  const total = r1(row.cells.reduce((s, c) => s + c.booked, 0))
  return (
    <>
      <RowLabel title={row.label} rowId={row.id}>
        <span className="truncate font-medium">{row.label}</span>
      </RowLabel>
      <div
        className={cn(
          "flex h-8 flex-col items-end justify-center gap-0.5 tabular",
          PIN_R
        )}
      >
        <span className="text-xs leading-none font-medium">{fmtH(total)}</span>
        <span className="text-[11px] leading-none text-muted-foreground">
          to assign
        </span>
      </div>
      {row.cells.map((c) =>
        c.booked > 0 ? (
          <Tooltip key={c.day}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={`Unassigned, ${fmtDay(c.day)}: ${fmtH(c.booked)} with no one on it`}
                  onClick={() => onAsk(row, c)}
                  className={cn(
                    cellBase,
                    "bg-warning/15 font-medium text-foreground hover:bg-warning/25",
                    c.day > FIRM_UNTIL && "pattern-hatch"
                  )}
                >
                  {fmtH(c.booked)}
                </button>
              }
            />
            <TooltipContent>
              {`${fmtCol(c.day)}: ${fmtH(c.booked)} booked with no one assigned`}
            </TooltipContent>
          </Tooltip>
        ) : (
          <div key={c.day} aria-hidden className="h-8" />
        )
      )}
    </>
  )
}
