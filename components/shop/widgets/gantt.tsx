"use client"

import {
  IconPackage,
  IconPlayerPauseFilled,
  IconArrowsShuffle,
  IconAlertTriangle,
} from "@tabler/icons-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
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
  type ISODate,
} from "@/lib/dates"
import {
  ganttRows,
  personName,
  viewDays,
  type GanttBar,
  type GanttRow,
} from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Place } from "../widget-frame"

const LANE = 24 // px per bar
const BAR = 20
const LABEL_COL = 150
const MAX_ROWS = 10

export function Gantt({
  data,
  spec,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "gantt" }>
  place?: Place
}) {
  const send = useShop((s) => s.send)
  const [showAll, setShowAll] = useState(false)
  const [setLanes, width] = useElementWidth<HTMLDivElement>()
  const days = viewDays(data, spec.range, spec.window)
  const rows = ganttRows(data, spec.groupBy, days, { jobIds: spec.jobIds })

  if (!rows.length) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nothing scheduled in this window.
      </p>
    )
  }

  const shown = showAll ? rows : rows.slice(0, MAX_ROWS)
  const n = days.length
  const col = width / n
  const idx = (d: ISODate) => {
    let i = days.findIndex((x) => x >= d)
    if (i === -1) i = n
    return i
  }
  const flags = {
    ooo: rows.some((r) => r.bars.some((b) => b.state.ooo)),
    hold: rows.some((r) => r.bars.some((b) => b.state.hold)),
    material: rows.some((r) => r.markers.length),
    tentative: days.some((d) => d > FIRM_UNTIL),
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto">
        <div className="min-w-[520px]">
          {/* Day headers */}
          <div className="flex border-b border-foreground/[0.06]">
            <div style={{ width: LABEL_COL }} className="shrink-0" />
            <div
              className="grid flex-1"
              style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}
            >
              {days.map((d) => (
                <div
                  key={d}
                  className={cn(
                    "flex h-6 flex-col items-center justify-center text-xs",
                    d === TODAY
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  {fmtCol(d)}
                  {isWeekend(d) && (
                    <span className="text-[8px] uppercase">weekend</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {shown.map((row, i) => (
            <GanttRowView
              key={row.id}
              row={row}
              days={days}
              col={col}
              idx={idx}
              lanesRef={i === 0 ? setLanes : undefined}
              data={data}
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

function GanttRowView({
  row,
  days,
  col,
  idx,
  lanesRef,
  data,
  groupBy,
  onAsk,
}: {
  row: GanttRow
  days: ISODate[]
  col: number
  idx: (d: ISODate) => number
  lanesRef?: (el: HTMLDivElement | null) => void
  data: ShopData
  groupBy: "job" | "workCentre" | "person"
  onAsk: (text: string) => void
}) {
  const n = days.length
  const width = col * n
  const lane = new Map(row.bars.map((b, i) => [b.op.id, i]))
  const markersBelow = row.markers.length > 0
  const dueOut =
    row.due &&
    (row.due < days[0] ? "before" : row.due > days[n - 1] ? "after" : undefined)
  const height =
    row.bars.length * LANE + 4 + (markersBelow ? 16 : 0) + (dueOut ? 18 : 0)

  // Bar geometry in px
  const geo = (b: GanttBar) => {
    const s = Math.max(0, idx(b.start))
    const e = Math.min(n - 1, idx(b.end) === n ? n - 1 : idx(b.end))
    const x = s * col + 2
    const w = Math.max(6, (e - s + 1) * col - 4)
    const y = (lane.get(b.op.id) ?? 0) * LANE + 2
    return { x, w, y, s, e }
  }

  const labelClick = () =>
    groupBy === "job"
      ? onAsk(`Tell me about job ${row.id}`)
      : onAsk(`Show ${row.label}`)

  return (
    <div className="flex border-b border-foreground/[0.06] last:border-b-0">
      <button
        type="button"
        onClick={labelClick}
        style={{ width: LABEL_COL }}
        className="group/label shrink-0 py-1.5 pr-3 text-left text-sm leading-[18px]"
      >
        {groupBy === "job" ? (
          <>
            <span className="block font-medium group-hover/label:underline">
              Job {row.id}
            </span>
            <span className="block text-xs leading-4 text-muted-foreground">
              {data.jobs[row.id].customer}
            </span>
          </>
        ) : (
          row.label
        )}
        {row.sub && (
          <span className="block text-xs text-primary">{row.sub}</span>
        )}
      </button>

      <div
        ref={lanesRef}
        className="relative flex-1"
        style={{ minHeight: height }}
      >
        {/* Day columns */}
        <div
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}
        >
          {days.map((d) => (
            <div
              key={d}
              className={cn(
                "border-l border-foreground/[0.04] first:border-l-0",
                d === TODAY && "bg-foreground/[0.03]",
                isWeekend(d) && "bg-muted/60",
                d > FIRM_UNTIL && "pattern-hatch"
              )}
            />
          ))}
        </div>

        {/* Due line */}
        {row.due && !dueOut && (
          <Tooltip>
            <TooltipTrigger
              render={
                <div
                  className="absolute inset-y-0 z-10 w-0.5 bg-bad"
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
        {dueOut && (
          <span
            className={cn(
              "absolute bottom-1 text-xs whitespace-nowrap text-bad",
              dueOut === "after" ? "right-1" : "left-1"
            )}
          >
            {dueOut === "after"
              ? `due ${fmtDay(row.due!)} →`
              : `← due ${fmtDay(row.due!)}`}
          </span>
        )}

        {/* Links & material connectors */}
        {width > 0 && (
          <svg
            className="pointer-events-none absolute inset-0 z-10 overflow-visible"
            width={width}
            height={height}
          >
            <defs>
              <marker
                id="arr"
                viewBox="0 0 6 6"
                refX="5"
                refY="3"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M0,0 L6,3 L0,6 z" className="fill-muted-foreground" />
              </marker>
              <marker
                id="arr-bad"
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
                    const x1 = a.x + a.w
                    const y1 = a.y + BAR / 2
                    const x2 = z.x
                    const y2 = z.y + BAR / 2
                    const ooo = b.state.ooo?.id === p.op.id
                    let d: string
                    if (!ooo && x2 >= x1 + 4)
                      d = `M${x1},${y1} H${x1 + 3} V${y2} H${x2}`
                    else {
                      const above = z.y < a.y
                      const yGap = above ? z.y + BAR + 1 : z.y - 2
                      d = `M${x1},${y1} H${x1 + 5} V${yGap} H${x2 - 7} V${y2} H${x2}`
                    }
                    return (
                      <path
                        key={`${p.op.id}>${b.op.id}`}
                        d={d}
                        fill="none"
                        strokeWidth={ooo ? 1.5 : 1}
                        strokeDasharray={ooo ? "3 2" : undefined}
                        className={
                          ooo ? "stroke-bad" : "stroke-muted-foreground/70"
                        }
                        markerEnd={ooo ? "url(#arr-bad)" : "url(#arr)"}
                      />
                    )
                  })
              )}
            {row.markers.map((m) => {
              const bar = row.bars.find((b) => b.op.id === m.opId)
              const i = idx(m.day)
              if (!bar || i >= n) return null
              const mx = i * col + 4
              const my = row.bars.length * LANE - 4
              const g = geo(bar)
              const bx = Math.max(mx + 8, g.x)
              return (
                <path
                  key={m.name}
                  d={`M${mx + 6},${my} H${bx} V${g.y + BAR}`}
                  fill="none"
                  strokeDasharray="1 2"
                  className={m.late ? "stroke-bad" : "stroke-muted-foreground"}
                />
              )
            })}
          </svg>
        )}

        {/* Bars */}
        {width > 0 &&
          row.bars.map((b) => {
            const g = geo(b)
            const inside = (g.e - g.s + 1) / n >= 0.4
            const st = b.state
            return (
              <Tooltip key={b.op.id}>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      onClick={() => onAsk(`Tell me about job ${b.op.jobId}`)}
                      aria-label={`${b.op.name}, Job ${b.op.jobId}, ${fmtDay(b.start)}${st.late ? ", past due date" : ""}`}
                      className={cn(
                        "absolute z-20 flex items-center gap-1 overflow-hidden rounded-[4px] px-1.5 text-left text-xs text-white",
                        st.hold
                          ? "bg-muted-foreground text-background"
                          : st.late
                            ? "bg-bad"
                            : st.inProgress
                              ? "bg-warning pattern-stripes text-foreground"
                              : "bg-scheduled",
                        st.hold && st.late && "ring-2 ring-bad",
                        st.ooo && "shadow-[inset_4px_0_0_var(--bad)]",
                        st.pushed && "outline-2 outline-bad outline-dashed"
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
                          className={cn("size-3 shrink-0", st.ooo && "ml-0.5")}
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

        {/* Outside labels */}
        {width > 0 &&
          row.bars.map((b) => {
            const g = geo(b)
            if ((g.e - g.s + 1) / n >= 0.4) return null
            const right = n - 1 - g.e >= g.s
            return (
              <span
                key={`${b.op.id}-l`}
                className="pointer-events-none absolute z-20 truncate text-xs leading-5 whitespace-nowrap"
                style={
                  right
                    ? {
                        left: g.x + g.w + 4,
                        top: g.y,
                        maxWidth: width - (g.x + g.w + 4),
                      }
                    : { right: width - g.x + 4, top: g.y, maxWidth: g.x - 4 }
                }
              >
                {b.label}
              </span>
            )
          })}

        {/* Material markers */}
        {width > 0 &&
          row.markers.map((m) => {
            const i = idx(m.day)
            const y = row.bars.length * LANE - 4
            if (i >= n) {
              return (
                <span
                  key={m.name}
                  className="absolute right-1 flex items-center gap-1 text-[10px] text-muted-foreground"
                  style={{ top: y + 4 }}
                >
                  <IconPackage className="size-3" /> {m.name} {fmtDayNc(m.day)}{" "}
                  →
                </span>
              )
            }
            return (
              <Tooltip key={m.name}>
                <TooltipTrigger
                  render={
                    <span
                      className={cn(
                        "absolute z-20 flex size-3 items-center justify-center rounded-full",
                        m.late ? "bg-bad" : "bg-foreground",
                        !m.ordered &&
                          "border border-dashed border-foreground bg-transparent"
                      )}
                      style={{ left: i * col - 2, top: y - 6 }}
                    />
                  }
                />
                <TooltipContent>
                  {m.ordered
                    ? `${m.name}: ETA ${fmtDay(m.day)}, needed at ${data.ops[m.opId!]?.name}${m.late ? ", holds the job past its due date" : ""}`
                    : `${m.name}: not ordered yet, waits until ${fmtDay(m.day)}, needed at ${data.ops[m.opId!]?.name}`}
                </TooltipContent>
              </Tooltip>
            )
          })}
        {width > 0 &&
          row.markers.map((m) => {
            const i = idx(m.day)
            if (i >= n) return null
            return (
              <span
                key={`${m.name}-label`}
                className="absolute z-20 text-[10px] whitespace-nowrap text-muted-foreground"
                style={{ left: i * col, top: row.bars.length * LANE + 2 }}
              >
                {m.name} · {fmtDayNc(m.day)}
              </span>
            )
          })}
      </div>
    </div>
  )
}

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
  const dot = "inline-block size-3 rounded-full"
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {item(<span className={cn(dot, "bg-scheduled")} />, "scheduled")}
      {item(
        <span className={cn(dot, "bg-warning pattern-stripes")} />,
        "in progress"
      )}
      {item(
        <span className={cn(dot, "flex items-center justify-center bg-bad")}>
          <IconAlertTriangle className="size-2 text-white" />
        </span>,
        "past due date"
      )}
      {item(
        <span
          className={cn(dot, "border-2 border-dashed border-foreground")}
        />,
        "proposed"
      )}
      {item(<span className="inline-block h-3 w-0.5 bg-bad" />, "required by")}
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
    </div>
  )
}
