"use client"

import {
  IconAlertTriangle,
  IconArrowsShuffle,
  IconCalendarEvent,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconMinus,
  IconPackage,
  IconPlayerPauseFilled,
  IconPlus,
} from "@tabler/icons-react"
import { useEffect, useId, useRef, useState } from "react"
import type * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useElementWidth } from "@/hooks/use-now"
import {
  fmtCol,
  fmtDay,
  fmtDayNc,
  FIRM_UNTIL,
  isWeekend,
  TODAY,
  workingDaysBetween,
  type ISODate,
} from "@/lib/dates"
import { ganttRows, personName, type GanttBar, type GanttRow } from "@/lib/shop"
import { useShop } from "@/lib/store"
import {
  dayNum,
  fmtPeriod,
  initialView,
  monthLabel,
  pan,
  PRESETS,
  toToday,
  toWorkday,
  viewWindow,
  ZOOMS,
  zoomAround,
  zoomLabel,
  zoomStep,
  type View,
} from "@/lib/timeline"
import type { ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Place } from "../widget-frame"

const LANE = 24 // px per bar lane
const BAR = 20
const LABEL_COL = 150
const MAX_ROWS = 10
/** Rough text width of a 12 px label; good enough to decide where a label fits. */
const textW = (s: string) => s.length * 6.3 + 8

export function Gantt({
  data,
  spec,
  place = "board",
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "gantt" }>
  place?: Place
}) {
  const send = useShop((s) => s.send)
  const [view, setView] = useState<View>(() =>
    initialView(spec.range, spec.window)
  )
  const [showAll, setShowAll] = useState(false)
  const [setAxis, width] = useElementWidth<HTMLDivElement>()
  const [timeline, setTimeline] = useState<HTMLDivElement | null>(null)
  const uid = useId().replace(/:/g, "")

  const days = viewWindow(data, view)
  const n = days.length
  const col = width / Math.max(1, n)
  const rows = ganttRows(data, spec.groupBy, days, { jobIds: spec.jobIds })
  const shown = showAll ? rows : rows.slice(0, MAX_ROWS)
  const idx = (d: ISODate) => {
    const i = days.findIndex((x) => x >= d)
    return i === -1 ? n : i
  }

  // Wheel / trackpad: horizontal (or shift) scroll moves through time, ⌘/Ctrl scroll zooms.
  const live = useRef({ days, col })
  useEffect(() => {
    live.current = { days, col }
  })
  useEffect(() => {
    if (!timeline) return
    let panAcc = 0
    let zoomAcc = 0
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        zoomAcc += e.deltaY
        if (Math.abs(zoomAcc) > 60) {
          const dir = zoomAcc < 0 ? 1 : -1
          zoomAcc = 0
          setView((v) =>
            zoomAround(v, live.current.days, zoomStep(v.span, dir))
          )
        }
        return
      }
      const dx =
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
          ? e.deltaX
          : e.shiftKey
            ? e.deltaY
            : 0
      if (!dx) return
      e.preventDefault()
      panAcc += dx
      const step = Math.max(12, live.current.col)
      const moved = Math.trunc(panAcc / step)
      if (moved) {
        panAcc -= moved * step
        setView((v) => pan(v, moved))
      }
    }
    timeline.addEventListener("wheel", onWheel, { passive: false })
    return () => timeline.removeEventListener("wheel", onWheel)
  }, [timeline])

  const onKeyDown = (e: React.KeyboardEvent) => {
    const k = e.key
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault()
      const dir = k === "ArrowLeft" ? -1 : 1
      setView((v) => pan(v, dir * (e.shiftKey ? v.span : 1)))
    } else if (k === "+" || k === "=") {
      setView((v) => zoomAround(v, days, zoomStep(v.span, 1)))
    } else if (k === "-" || k === "_") {
      setView((v) => zoomAround(v, days, zoomStep(v.span, -1)))
    } else if (k === "t" || k === "T") {
      setView(toToday)
    }
  }

  const flags = {
    ooo: rows.some((r) => r.bars.some((b) => b.state.ooo)),
    hold: rows.some((r) => r.bars.some((b) => b.state.hold)),
    material: rows.some((r) => r.markers.length),
    tentative: days.some((d) => d > FIRM_UNTIL),
  }
  // Labels sit on a halo in the surface colour, so no line ever runs through text.
  const surface = place === "board" ? "var(--card)" : "var(--background)"

  return (
    <div
      className="flex flex-col gap-3"
      style={
        {
          "--gantt-surface": surface,
          "--gantt-bg": surface,
        } as React.CSSProperties
      }
    >
      <Toolbar view={view} days={days} setView={setView} place={place} />

      <div
        ref={setTimeline}
        tabIndex={0}
        role="group"
        aria-label={`Timeline, ${fmtPeriod(days[0], days[n - 1])}. Arrow keys move, plus and minus zoom, T jumps to today.`}
        aria-keyshortcuts="ArrowLeft ArrowRight + - T"
        onKeyDown={onKeyDown}
        className="-mx-1 overflow-x-auto overflow-y-hidden rounded-xl px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <div className="min-w-[520px]">
          <TimeAxis days={days} col={col} axisRef={setAxis} />

          {!rows.length && (
            <div className="flex flex-col items-center gap-2 py-8 text-sm text-muted-foreground">
              Nothing scheduled in this window.
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setView(toToday)}
              >
                Back to today
              </Button>
            </div>
          )}

          {width > 0 &&
            shown.map((row) => (
              <GanttRowView
                key={row.id}
                row={row}
                days={days}
                col={col}
                idx={idx}
                data={data}
                uid={uid}
                groupBy={spec.groupBy}
                onAsk={(t) => send(t)}
              />
            ))}
        </div>
      </div>

      {rows.length > MAX_ROWS && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll
            ? `Show fewer (first ${MAX_ROWS})`
            : `Show all ${rows.length}`}
        </Button>
      )}

      <Legend flags={flags} />
    </div>
  )
}

/* ───────────────────────── Toolbar ───────────────────────── */

function Tip({ tip, children }: { tip: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent>{tip}</TooltipContent>
    </Tooltip>
  )
}

function Toolbar({
  view,
  days,
  setView,
  place,
}: {
  view: View
  days: ISODate[]
  setView: React.Dispatch<React.SetStateAction<View>>
  place: Place
}) {
  const showsToday = days.includes(TODAY)
  const canIn = view.span > ZOOMS[0]
  const canOut = view.span < ZOOMS[ZOOMS.length - 1]
  return (
    <div
      className={cn(
        // A control strip across the full width of the card, ruled above and below.
        "flex flex-wrap items-center gap-2 border-y border-foreground/[0.06] py-2",
        place === "board" ? "-mx-5 px-5" : "-mx-4 px-4"
      )}
    >
      <div className="flex items-center rounded-full bg-muted/70 p-0.5">
        <Tip tip="Earlier (←, Shift ← for a page)">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Earlier"
            onClick={() => setView((v) => pan(v, -v.span))}
          >
            <IconChevronLeft />
          </Button>
        </Tip>
        <Tip tip="Jump to this week (T)">
          <Button
            variant="ghost"
            size="sm"
            className={cn("px-2.5", showsToday && "text-muted-foreground")}
            onClick={() => setView(toToday)}
          >
            Today
          </Button>
        </Tip>
        <Tip tip="Later (→, Shift → for a page)">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Later"
            onClick={() => setView((v) => pan(v, v.span))}
          >
            <IconChevronRight />
          </Button>
        </Tip>
      </div>

      <PeriodPicker days={days} setView={setView} />

      <span className="flex-1" />

      <div className="flex items-center rounded-full bg-muted/70 p-0.5">
        <Tip tip="Zoom out (−, or ⌘ scroll)">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom out"
            disabled={!canOut}
            onClick={() =>
              setView((v) => zoomAround(v, days, zoomStep(v.span, -1)))
            }
          >
            <IconMinus />
          </Button>
        </Tip>
        <span
          className="min-w-[4.5rem] text-center text-xs text-muted-foreground tabular"
          aria-live="polite"
        >
          {zoomLabel(view.span)}
        </span>
        <Tip tip="Zoom in (+, or ⌘ scroll)">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom in"
            disabled={!canIn}
            onClick={() =>
              setView((v) => zoomAround(v, days, zoomStep(v.span, 1)))
            }
          >
            <IconPlus />
          </Button>
        </Tip>
      </div>
    </div>
  )
}

function PeriodPicker({
  days,
  setView,
}: {
  days: ISODate[]
  setView: React.Dispatch<React.SetStateAction<View>>
}) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(days[0])
  const [to, setTo] = useState(days[days.length - 1])
  const valid = !!from && !!to && from <= to
  const apply = (v: View) => {
    setView(v)
    setOpen(false)
  }
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setFrom(days[0])
          setTo(days[days.length - 1])
        }
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 px-2.5 font-medium"
          >
            <IconCalendarEvent data-icon="inline-start" />
            <span className="tabular">
              {fmtPeriod(days[0], days[days.length - 1])}
            </span>
            <IconChevronDown
              data-icon="inline-end"
              className="text-muted-foreground"
            />
          </Button>
        }
      />
      <PopoverContent align="start" className="w-80 gap-1 p-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => apply(p.view())}
            className="rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-muted"
          >
            {p.label}
          </button>
        ))}
        <Separator className="my-1" />
        <form
          className="flex flex-col gap-2 p-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!valid) return
            const start = toWorkday(from)
            apply({
              start,
              span: Math.min(
                130,
                Math.max(1, workingDaysBetween(start, to).length)
              ),
            })
          }}
        >
          <span className="text-xs font-medium text-muted-foreground">
            Custom range
          </span>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              From
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-8 px-2.5 text-xs"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              To
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-8 px-2.5 text-xs"
              />
            </label>
          </div>
          {!valid && (
            <span className="text-xs text-bad">
              The end must be after the start.
            </span>
          )}
          <Button type="submit" size="sm" disabled={!valid}>
            Show these dates
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}

/* ───────────────────────── Time axis ───────────────────────── */

function TimeAxis({
  days,
  col,
  axisRef,
}: {
  days: ISODate[]
  col: number
  axisRef: (el: HTMLDivElement | null) => void
}) {
  // Density: full "Mon 7" when there is room, the day number when tight, Mondays only when zoomed far out.
  const mode = col >= 52 ? "full" : col >= 22 ? "num" : "mondays"
  const monthStarts = days
    .map((d, i) => ({ d, i }))
    .filter(({ d, i }) => i === 0 || d.slice(0, 7) !== days[i - 1].slice(0, 7))
  return (
    <div className="flex border-b border-foreground/[0.06]">
      <div style={{ width: LABEL_COL }} className="shrink-0" />
      <div ref={axisRef} className="relative h-10 flex-1">
        {monthStarts.map(({ d, i }, k) => {
          const next = monthStarts[k + 1]
          // Skip a month label that would crowd the next one.
          if (next && (next.i - i) * col < 64) return null
          return (
            <span
              key={d}
              className="absolute top-0 text-[11px] font-medium whitespace-nowrap text-foreground/70"
              style={{
                left: Math.min(
                  i * col + (i === 0 ? 0 : 4),
                  Math.max(0, days.length * col - 58)
                ),
              }}
            >
              {monthLabel(d)}
            </span>
          )
        })}
        {days.map((d, i) => {
          const isToday = d === TODAY
          const monday = new Date(`${d}T00:00:00Z`).getUTCDay() === 1
          if (mode === "mondays" && !monday && !isToday) return null
          const label = mode === "full" ? fmtCol(d) : String(dayNum(d))
          return (
            <span
              key={d}
              className="absolute top-[18px] flex h-5 items-center justify-center"
              style={
                mode === "mondays"
                  ? {
                      left: i * col - 2,
                      width: 28,
                      justifyContent: "flex-start",
                    }
                  : { left: i * col, width: col }
              }
            >
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs leading-5 whitespace-nowrap tabular",
                  isToday
                    ? "bg-foreground font-medium text-background"
                    : isWeekend(d)
                      ? "text-muted-foreground/60"
                      : "text-muted-foreground"
                )}
                title={isToday ? `Today, ${fmtDay(d)}` : fmtDay(d)}
              >
                {label}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

/* ───────────────────────── Rows ───────────────────────── */

function GanttRowView({
  row,
  days,
  col,
  idx,
  data,
  uid,
  groupBy,
  onAsk,
}: {
  row: GanttRow
  days: ISODate[]
  col: number
  idx: (d: ISODate) => number
  data: ShopData
  uid: string
  groupBy: "job" | "workCentre" | "person"
  onAsk: (text: string) => void
}) {
  const n = days.length
  const width = col * n
  const lane = new Map(row.bars.map((b, i) => [b.op.id, i]))
  const lanesH = row.bars.length * LANE
  const markersBelow = row.markers.length > 0
  const dueOut =
    row.due &&
    (row.due < days[0] ? "before" : row.due > days[n - 1] ? "after" : undefined)
  const height = lanesH + 6 + (markersBelow ? 18 : 0) + (dueOut ? 18 : 0)
  const sparse = col < 22 // far zoomed out: draw week lines only

  const geo = (b: GanttBar) => {
    const s = Math.max(0, idx(b.start))
    const e = Math.min(n - 1, idx(b.end) === n ? n - 1 : idx(b.end))
    const x = s * col + 2
    const w = Math.max(6, (e - s + 1) * col - 4)
    const y = (lane.get(b.op.id) ?? 0) * LANE + 3
    return { x, w, y, s, e }
  }

  const labelClick = () =>
    groupBy === "job"
      ? onAsk(`Tell me about job ${row.id}`)
      : onAsk(`Show ${row.label}`)

  return (
    <div
      className={cn(
        "group/row flex border-b border-foreground/[0.06] bg-[var(--gantt-bg)] transition-colors duration-150 ease-out last:border-b-0",
        // Hover or keyboard focus tints the whole row; label halos follow the same tint.
        "hover:[--gantt-bg:color-mix(in_oklch,var(--gantt-surface)_95.5%,var(--foreground))]",
        "focus-within:[--gantt-bg:color-mix(in_oklch,var(--gantt-surface)_95.5%,var(--foreground))]"
      )}
    >
      <button
        type="button"
        onClick={labelClick}
        style={{ width: LABEL_COL }}
        className="group/label shrink-0 py-2 pr-3 pl-2 text-left text-sm leading-[18px]"
      >
        {groupBy === "job" ? (
          <>
            <span className="block font-medium group-hover/label:underline">
              Job {row.id}
            </span>
            <span className="block truncate text-xs leading-4 text-muted-foreground transition-colors group-hover/row:text-foreground/70">
              {data.jobs[row.id].customer}
            </span>
          </>
        ) : (
          <span className="block truncate font-medium group-hover/label:underline">
            {row.label}
          </span>
        )}
        {row.sub && (
          <span className="block text-xs text-muted-foreground">{row.sub}</span>
        )}
      </button>

      <div className="relative flex-1" style={{ height: Math.max(height, 44) }}>
        {/* Day columns: today tinted, weekends muted, tentative hatched; lines thin, Mondays a touch stronger */}
        {days.map((d, i) => {
          const monday = new Date(`${d}T00:00:00Z`).getUTCDay() === 1
          return (
            <div
              key={d}
              className={cn(
                "absolute inset-y-0",
                i > 0 &&
                  (monday
                    ? "border-l border-foreground/[0.08]"
                    : !sparse && "border-l border-foreground/[0.035]"),
                d === TODAY && "bg-foreground/[0.035]",
                isWeekend(d) && "bg-muted/50",
                d > FIRM_UNTIL && "pattern-hatch"
              )}
              style={{ left: i * col, width: col }}
            />
          )
        })}

        {/* Due line (under bars and labels) */}
        {row.due && !dueOut && (
          <Tooltip>
            <TooltipTrigger
              render={
                <div
                  className="absolute inset-y-0 z-10 w-0.5 rounded-full bg-bad/80"
                  style={{
                    left:
                      (idx(row.due) + (days.includes(row.due) ? 1 : 0)) * col -
                      1,
                  }}
                />
              }
            />
            <TooltipContent>Due {fmtDay(row.due)}</TooltipContent>
          </Tooltip>
        )}

        {/* Connectors: leave the step from its bottom edge, travel in the gap between lanes,
            enter the next step from the top — never across a label. */}
        <svg
          className="pointer-events-none absolute inset-0 z-10 overflow-visible"
          width={width}
          height={height}
          aria-hidden
        >
          <defs>
            <marker
              id={`arr-${uid}`}
              viewBox="0 0 6 6"
              refX="5"
              refY="3"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0,0 L6,3 L0,6 z" className="fill-muted-foreground/80" />
            </marker>
            <marker
              id={`arr-bad-${uid}`}
              viewBox="0 0 6 6"
              refX="5"
              refY="3"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0,0 L6,3 L0,6 z" className="fill-bad" />
            </marker>
          </defs>
          {groupBy === "job" &&
            row.bars.flatMap((b) =>
              b.op.after
                .map((pid) => row.bars.find((x) => x.op.id === pid))
                .filter((p): p is GanttBar => !!p)
                .map((p) => {
                  const a = geo(p)
                  const z = geo(b)
                  const below = z.y > a.y
                  const sx = Math.max(a.x + 4, a.x + a.w - 8)
                  const sy = below ? a.y + BAR : a.y
                  const ex = z.x + Math.min(8, z.w / 2)
                  const ey = below ? z.y - 1 : z.y + BAR + 1
                  const gap = below ? z.y - 3 : z.y + BAR + 3
                  const ooo = b.state.ooo?.id === p.op.id
                  const d =
                    Math.abs(ex - sx) < 2
                      ? `M${sx},${sy} V${ey}`
                      : `M${sx},${sy} V${gap} H${ex} V${ey}`
                  return (
                    <path
                      key={`${p.op.id}>${b.op.id}`}
                      d={d}
                      fill="none"
                      strokeWidth={ooo ? 1.5 : 1}
                      strokeLinejoin="round"
                      strokeDasharray={ooo ? "3 2" : undefined}
                      className={
                        ooo ? "stroke-bad" : "stroke-muted-foreground/60"
                      }
                      markerEnd={`url(#${ooo ? "arr-bad" : "arr"}-${uid})`}
                    />
                  )
                })
            )}
          {row.markers.map((m) => {
            const bar = row.bars.find((b) => b.op.id === m.opId)
            const i = idx(m.day)
            if (!bar || i >= n || m.day < days[0]) return null
            const mx = i * col + 5
            const my = lanesH + 8
            const g = geo(bar)
            const bx = Math.min(Math.max(mx, g.x + 6), g.x + g.w - 6)
            return (
              <path
                key={m.name}
                d={`M${mx},${my} H${bx} V${g.y + BAR}`}
                fill="none"
                strokeDasharray="1 3"
                strokeLinecap="round"
                strokeWidth={1.25}
                className={m.late ? "stroke-bad" : "stroke-muted-foreground"}
              />
            )
          })}
        </svg>

        {/* Bars */}
        {row.bars.map((b) => {
          const g = geo(b)
          const st = b.state
          const iconsW =
            (st.late ? 14 : 0) + (st.ooo ? 14 : 0) + (st.hold ? 14 : 0)
          const tw = textW(b.label)
          const inside = g.w >= tw + iconsW + 6
          const clipL = b.start < days[0]
          const clipR = b.end > days[n - 1]
          return (
            <Tooltip key={b.op.id}>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={() => onAsk(`Tell me about job ${b.op.jobId}`)}
                    aria-label={`${b.op.name}, Job ${b.op.jobId}, ${fmtDay(b.start)}${st.late ? ", past due date" : ""}`}
                    className={cn(
                      "absolute z-20 flex items-center gap-1 overflow-hidden rounded-md px-1.5 text-left text-xs font-medium text-white transition-[filter] duration-150 hover:brightness-110",
                      st.hold
                        ? "bg-muted-foreground text-background"
                        : st.late
                          ? "bg-bad"
                          : st.inProgress
                            ? "bg-warning pattern-stripes text-foreground"
                            : "bg-scheduled",
                      st.hold && st.late && "ring-2 ring-bad",
                      st.ooo && "shadow-[inset_3px_0_0_var(--bad)]",
                      st.pushed && "outline-2 outline-bad outline-dashed",
                      clipL && "rounded-l-none",
                      clipR && "rounded-r-none"
                    )}
                    style={{ left: g.x, width: g.w, top: g.y, height: BAR }}
                  >
                    {st.late && (
                      <IconAlertTriangle
                        className="size-3 shrink-0"
                        aria-hidden
                      />
                    )}
                    {st.ooo && (
                      <IconArrowsShuffle
                        className="size-3 shrink-0"
                        aria-hidden
                      />
                    )}
                    {st.hold && (
                      <IconPlayerPauseFilled
                        className="size-3 shrink-0"
                        aria-hidden
                      />
                    )}
                    {inside && <span className="truncate">{b.label}</span>}
                  </button>
                }
              />
              <TooltipContent className="flex-col items-start gap-0">
                <span className="font-medium">
                  {b.op.name} · Job {b.op.jobId}
                </span>
                <span>
                  {b.op.hours} h · {personName(data, b.op.personId)} ·{" "}
                  {fmtDay(b.start)}
                  {b.end !== b.start ? ` – ${fmtDay(b.end)}` : ""}
                </span>
                {st.ooo && (
                  <span>
                    out of order: starts before {st.ooo.name} ends
                    {st.ooo.bookings[0]
                      ? ` (${fmtDayNc(st.ooo.bookings[0].day)})`
                      : " (not booked)"}
                  </span>
                )}
                {data.materials
                  .filter((m) => m.opId === b.op.id)
                  .map((m) => (
                    <span key={m.id}>
                      {m.name}{" "}
                      {m.state === "ordered"
                        ? `ordered · ETA ${fmtDayNc(m.eta!)}`
                        : m.state === "received"
                          ? "here"
                          : "not ordered"}
                    </span>
                  ))}
              </TooltipContent>
            </Tooltip>
          )
        })}

        {/* Outside labels: on the side with room, on a halo so lines pass behind them */}
        {row.bars.map((b) => {
          const g = geo(b)
          const st = b.state
          const iconsW =
            (st.late ? 14 : 0) + (st.ooo ? 14 : 0) + (st.hold ? 14 : 0)
          const tw = textW(b.label)
          if (g.w >= tw + iconsW + 6) return null
          const roomR = width - (g.x + g.w) - 4
          const roomL = g.x - 4
          const right = roomR >= tw || (roomL < tw && roomR >= roomL)
          return (
            <span
              key={`${b.op.id}-l`}
              className="pointer-events-none absolute z-30 truncate rounded px-1 text-xs leading-5 whitespace-nowrap text-foreground/85"
              style={{
                top: g.y,
                background:
                  "color-mix(in oklch, var(--gantt-bg) 92%, transparent)",
                ...(right
                  ? { left: g.x + g.w + 3, maxWidth: Math.max(0, roomR) }
                  : { right: width - g.x + 3, maxWidth: Math.max(0, roomL) }),
              }}
            >
              {b.label}
            </span>
          )
        })}

        {/* Material markers, on their own line under the bars */}
        {row.markers.map((m) => {
          const i = idx(m.day)
          const y = lanesH + 8
          if (i >= n || m.day < days[0]) {
            const after = i >= n
            return (
              <span
                key={m.name}
                className={cn(
                  "absolute z-30 flex items-center gap-1 rounded px-1 text-[11px] whitespace-nowrap text-muted-foreground",
                  after ? "right-1" : "left-1"
                )}
                style={{ top: y - 7, background: "var(--gantt-bg)" }}
              >
                {!after && "← "}
                <IconPackage className="size-3" aria-hidden /> {m.name}{" "}
                {fmtDayNc(m.day)}
                {after && " →"}
              </span>
            )
          }
          return (
            <span key={m.name}>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span
                      className={cn(
                        "absolute z-30 size-2.5 rounded-full ring-2 ring-[var(--gantt-bg)]",
                        m.late ? "bg-bad" : "bg-foreground",
                        !m.ordered &&
                          "border border-dashed border-foreground bg-[var(--gantt-bg)]"
                      )}
                      style={{ left: i * col, top: y - 5 }}
                    />
                  }
                />
                <TooltipContent>
                  {m.ordered
                    ? `${m.name}: ETA ${fmtDay(m.day)}, needed at ${data.ops[m.opId!]?.name}${m.late ? ", holds the job past its due date" : ""}`
                    : `${m.name}: not ordered yet, waits until ${fmtDay(m.day)}, needed at ${data.ops[m.opId!]?.name}`}
                </TooltipContent>
              </Tooltip>
              <span
                className="absolute z-30 rounded px-1 text-[11px] leading-4 whitespace-nowrap text-muted-foreground"
                style={{
                  left: i * col + 12,
                  top: y - 8,
                  background: "var(--gantt-bg)",
                }}
              >
                {m.name} · {fmtDayNc(m.day)}
              </span>
            </span>
          )
        })}

        {/* Due date outside the window */}
        {dueOut && (
          <span
            className={cn(
              "absolute bottom-1 z-30 rounded px-1 text-xs whitespace-nowrap text-bad",
              dueOut === "after" ? "right-0" : "left-0"
            )}
            style={{ background: "var(--gantt-bg)" }}
          >
            {dueOut === "after"
              ? `due ${fmtDay(row.due!)} →`
              : `← due ${fmtDay(row.due!)}`}
          </span>
        )}
      </div>
    </div>
  )
}

/* ───────────────────────── Legend ───────────────────────── */

function Legend({
  flags,
}: {
  flags: { ooo: boolean; hold: boolean; material: boolean; tentative: boolean }
}) {
  const item = (swatch: React.ReactNode, label: string) => (
    <span className="flex items-center gap-1.5">
      {swatch}
      {label}
    </span>
  )
  const dot = "inline-block size-2.5 rounded-full"
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {item(<span className={cn(dot, "bg-scheduled")} />, "scheduled")}
      {item(
        <span className={cn(dot, "bg-warning pattern-stripes")} />,
        "in progress"
      )}
      {item(<span className={cn(dot, "bg-bad")} />, "past due date")}
      {item(
        <span className={cn(dot, "border border-dashed border-foreground")} />,
        "proposed"
      )}
      {item(
        <span className="inline-block h-3 w-0.5 rounded-full bg-bad/80" />,
        "required by"
      )}
      {flags.hold &&
        item(<span className={cn(dot, "bg-muted-foreground")} />, "on hold")}
      {flags.material &&
        item(<span className={cn(dot, "bg-foreground")} />, "material arrives")}
      {flags.ooo &&
        item(
          <IconArrowsShuffle className="size-3 text-bad" />,
          "out of order: starts before a step it waits for ends"
        )}
      {flags.tentative &&
        item(
          <span className={cn(dot, "rounded-sm pattern-hatch")} />,
          "tentative (past the 2-week firm horizon)"
        )}
      <span className="ml-auto hidden text-muted-foreground/70 @[640px]:inline">
        Shift-scroll to move · ⌘-scroll to zoom
      </span>
    </div>
  )
}
