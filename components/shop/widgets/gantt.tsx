"use client"

import {
  IconAlertTriangle,
  IconCalendarEvent,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconGripVertical,
  IconInfoCircle,
  IconPackage,
  IconPlayerPauseFilled,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react"
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import type * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  calendarDefaults,
  dateToIso,
  isoToDate,
} from "@/components/shop/date-picker"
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
  addDays,
  addWorkingDays,
  fmtCol,
  fmtDay,
  fmtDayNc,
  FIRM_UNTIL,
  isWeekend,
  TODAY,
  workingDaysBetween,
  type ISODate,
} from "@/lib/dates"
import {
  ganttRows,
  personName,
  viewDays,
  type GanttBar,
  type GanttRow,
} from "@/lib/shop"
import { previewJobShift, previewMove } from "@/lib/move"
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
import type { GroupBy, ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Place } from "../widget-frame"
import { GanttPreview, type PreviewState } from "./gantt-preview"

const LANE = 30 // px per step row (one bar each)
const BAR = 20
const BAR_Y = (LANE - BAR) / 2
const HEAD = 36 // group header row: name + summary strip
const LABEL_BOARD = 184
const LABEL_COMPACT = 124
const MAX_ROWS = 10
/**
 * Column widths for the segmented control (px per working day). The period follows:
 * as many days show as fit, so bars and their names never get squeezed.
 */
const WIDTHS = [
  { key: "overview", label: "Overview", w: 24 },
  { key: "narrow", label: "Narrow", w: 48 },
  { key: "medium", label: "Medium", w: 80 },
  { key: "wide", label: "Wide", w: 120 },
] as const
type Density = (typeof WIDTHS)[number]["key"]
const spanFor = (width: number, w: number) =>
  Math.max(3, Math.min(130, Math.floor(width / w)))

type DragState =
  | {
      kind: "bar"
      opId: string
      fromRow: string
      row: string
      day: ISODate
      span: number
      note?: string
      refused?: boolean
    }
  | {
      kind: "job"
      jobId: string
      delta: number
      note?: string
      refused?: boolean
    }

type Dnd = {
  enabled: boolean
  drag: DragState | null
  barDown: (e: React.PointerEvent, b: GanttBar, rowId: string) => void
  barKey: (e: React.KeyboardEvent, b: GanttBar, rowId: string) => void
  /** The row grip: drag up/down to reorder; sideways moves a whole job in time. */
  gripDown: (e: React.PointerEvent, rowId: string) => void
  gripKey: (e: React.KeyboardEvent, rowId: string) => void
  consumeClick: () => boolean
  /** Steps a pending confirmation would move: op id → new day. */
  proposed: Record<string, ISODate>
}

/** Signed number of working days from a to b. */
function workdayDiff(a: ISODate, b: ISODate) {
  if (a === b) return 0
  return a < b
    ? workingDaysBetween(a, addDays(b, -1)).length
    : -workingDaysBetween(b, addDays(a, -1)).length
}

/** Sort rows into a saved order; rows the order doesn't know yet keep their natural place at the end. */
function applyOrder<T extends { id: string }>(rows: T[], order?: string[]) {
  if (!order?.length) return rows
  const pos = new Map(order.map((id, i) => [id, i]))
  return rows
    .map((r, i) => ({ r, i, p: pos.get(r.id) }))
    .sort((a, b) =>
      a.p !== undefined && b.p !== undefined
        ? a.p - b.p
        : a.p === undefined && b.p === undefined
          ? a.i - b.i
          : a.p === undefined
            ? 1
            : -1
    )
    .map((x) => x.r)
}

/** Nearest ancestor that scrolls vertically (the work pane). */
function scrollParent(el: HTMLElement | null) {
  let e = el?.parentElement ?? null
  while (e && !/auto|scroll/.test(getComputedStyle(e).overflowY))
    e = e.parentElement
  return e
}

/** A row being dragged up or down to a new place in the list. */
type Lift = { id: string; dy: number; from: number; to: number; h: number }

export function Gantt({
  data,
  spec,
  place = "board",
  draggable = false,
  onReorder,
  onCollapse,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "gantt" }>
  place?: Place
  /** Bars can be dragged to move them (board and chat; never in cards or previews). */
  draggable?: boolean
  /** Rows were dragged into a new order (all row ids, for this grouping). */
  onReorder?: (groupBy: GroupBy, ids: string[]) => void
  /** Groups were folded or unfolded (the collapsed ids, for this grouping). */
  onCollapse?: (groupBy: GroupBy, ids: string[]) => void
}) {
  const labelW = place === "board" ? LABEL_BOARD : LABEL_COMPACT
  const send = useShop((s) => s.send)
  // Position = which working day is first on screen, plus a sub-day pixel offset
  // so the timeline glides under a trackpad instead of jumping a day at a time.
  const [pos, setPos] = useState<{ view: View; frac: number }>(() => ({
    view: initialView(spec.range, spec.window),
    frac: 0,
  }))
  const { view, frac } = pos
  const setView: React.Dispatch<React.SetStateAction<View>> = (next) =>
    setPos((p) => ({
      view: typeof next === "function" ? next(p.view) : next,
      frac: 0,
    }))
  const [showAll, setShowAll] = useState(false)
  const [setAxisWidth, width] = useElementWidth<HTMLDivElement>()
  const axisEl = useRef<HTMLDivElement | null>(null)
  const setAxis = (el: HTMLDivElement | null) => {
    axisEl.current = el
    setAxisWidth(el)
  }
  const [timeline, setTimeline] = useState<HTMLDivElement | null>(null)
  const uid = useId().replace(/:/g, "")

  // A chosen column width decides how many days are on screen (and keeps doing so as
  // the pane resizes). A custom zoom (⌘-scroll, +/−, a picked period) uses view.span.
  // Fixed-window previews (chat) keep their window.
  const [density, setDensity] = useState<Density | null>(
    spec.window ? null : "medium"
  )
  const densityW = density ? WIDTHS.find((d) => d.key === density)!.w : 0
  const span = densityW && width > 0 ? spanFor(width, densityW) : view.span
  const days = viewWindow(data, { start: view.start, span }) // what is on screen
  const col = width / Math.max(1, days.length)
  // One working day of buffer either side, so content can slide in while panning.
  const ext = viewWindow(data, {
    start: addWorkingDays(view.start, -1),
    span: span + 2,
  })
  const shift = Math.max(0, ext.indexOf(view.start)) * col + frac
  const n = ext.length
  // Stable rows: for the job view, which rows show, their order and their lanes are
  // decided over a wide window, so panning moves bars instead of adding, dropping or
  // reshuffling rows (and the table keeps its height).
  const wideFrom = ext[0] < addDays(TODAY, -28) ? ext[0] : addDays(TODAY, -28)
  const wideTo =
    ext[n - 1] > addDays(TODAY, 91) ? ext[n - 1] : addDays(TODAY, 91)
  const naturalRows = ganttRows(
    data,
    spec.groupBy,
    spec.groupBy === "job"
      ? viewDays(data, "twoWeeks", { from: wideFrom, to: wideTo })
      : ext,
    { jobIds: spec.jobIds }
  )
  // The user's own row order (dragged by the grip), kept per grouping.
  const [orders, setOrders] = useState(spec.rowOrder ?? {})
  const rows = applyOrder(naturalRows, orders[spec.groupBy])
  const shown = showAll ? rows : rows.slice(0, MAX_ROWS)
  // Folded groups, kept per grouping (everything starts open).
  const [folds, setFolds] = useState(spec.collapsed ?? {})
  const folded = new Set(folds[spec.groupBy] ?? [])
  const setFolded = (ids: string[]) => {
    setFolds((f) => ({ ...f, [spec.groupBy]: ids }))
    onCollapse?.(spec.groupBy, ids)
  }
  const toggleGroup = (id: string) =>
    setFolded(
      folded.has(id) ? [...folded].filter((x) => x !== id) : [...folded, id]
    )
  const allFolded = shown.length > 0 && shown.every((r) => folded.has(r.id))
  const idx = (d: ISODate) => {
    const i = ext.findIndex((x) => x >= d)
    return i === -1 ? n : i
  }

  const live = useRef({ days, col, ext, shift, span })
  useEffect(() => {
    live.current = { days, col, ext, shift, span }
  })
  /** A custom zoom step leaves the named widths. */
  const zoomBy = (dir: 1 | -1, around: ISODate[] = live.current.days) => {
    const from = live.current.span
    setDensity(null)
    setView((v) =>
      zoomAround({ ...v, span: from }, around, zoomStep(from, dir))
    )
  }
  const pickWidth = (d: Density) => {
    const w = WIDTHS.find((x) => x.key === d)!.w
    setDensity(d)
    if (width > 0)
      setView((v) =>
        zoomAround(
          { ...v, span: live.current.span },
          live.current.days,
          spanFor(width, w)
        )
      )
  }

  /** Move by pixels; whole columns roll into the start day, the rest stays as offset. */
  const panPx = (px: number) =>
    setPos((p) => {
      const c = live.current.col
      if (c <= 0) return p
      let f = p.frac + px
      let v = p.view
      let guard = 0
      while (f >= c && guard++ < 400) {
        f -= c
        v = pan(v, 1)
      }
      while (f < 0 && guard++ < 400) {
        f += c
        v = pan(v, -1)
      }
      return { view: v, frac: f }
    })

  // Eased glide for buttons and keys (ease-out, ~240 ms); a new gesture cancels it.
  const anim = useRef<number | null>(null)
  const cancelGlide = () => {
    if (anim.current) cancelAnimationFrame(anim.current)
    anim.current = null
  }
  const glide = (px: number) => {
    cancelGlide()
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce || !px) {
      panPx(px)
      return
    }
    let t0: number | undefined // taken from the first frame
    const dur = 240
    let done = 0
    const tick = (t: number) => {
      t0 ??= t
      const k = Math.min(1, (t - t0) / dur)
      const eased = 1 - Math.pow(1 - k, 3)
      const target = px * eased
      panPx(target - done)
      done = target
      anim.current = k < 1 ? requestAnimationFrame(tick) : null
    }
    anim.current = requestAnimationFrame(tick)
  }
  const step = (dir: 1 | -1, page = true) =>
    glide(dir * (page ? span : 1) * col)
  const goToday = () => {
    const target = toToday(view).start
    const d = workdayDiff(view.start, target)
    if (Math.abs(d) <= view.span * 2) glide(d * col - frac)
    else setView(toToday)
  }

  // Wheel / trackpad. Each gesture locks to one axis: sideways moves the timeline,
  // up-down scrolls the page — never both. ⌘/Ctrl + scroll zooms. Deltas are
  // batched per animation frame so motion stays smooth.
  useEffect(() => {
    if (!timeline) return
    let lock: "x" | "y" | null = null
    let unlock: ReturnType<typeof setTimeout> | undefined
    let pending = 0
    let raf = 0
    let zoomAcc = 0
    const flush = () => {
      raf = 0
      const px = pending
      pending = 0
      if (px) panPx(px)
    }
    const onWheel = (e: WheelEvent) => {
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        zoomAcc += e.deltaY * unit
        if (Math.abs(zoomAcc) > 60) {
          const dir = zoomAcc < 0 ? 1 : -1
          zoomAcc = 0
          const from = live.current.span
          setDensity(null)
          setPos((p) => ({
            view: zoomAround(
              { ...p.view, span: from },
              live.current.days,
              zoomStep(from, dir)
            ),
            frac: 0,
          }))
        }
        return
      }
      if (!lock) {
        lock = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) ? "x" : "y"
      }
      clearTimeout(unlock)
      unlock = setTimeout(() => (lock = null), 180)
      if (lock === "y") return // let the page scroll
      e.preventDefault()
      cancelGlide()
      pending += (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit
      if (!raf) raf = requestAnimationFrame(flush)
    }
    timeline.addEventListener("wheel", onWheel, { passive: false })
    return () => {
      timeline.removeEventListener("wheel", onWheel)
      clearTimeout(unlock)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [timeline])

  /* ─────────────── Drag to move (brief §8) ─────────────── */
  const applyMove = useShop((s) => s.applyMove)
  const undo = useShop((s) => s.undo)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [preview, setPreview] = useState<PreviewState | null>(null)
  // Where the floating confirmation sits, relative to the Gantt (next to the drop).
  const [anchor, setAnchor] = useState<{
    left: number
    top: number
    above: boolean
  } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  // The drag label floats above the dashed ghost like a tooltip; it is placed straight
  // from the ghost's rectangle after every render, so it tracks the pointer and auto-scroll.
  const tipRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const tip = tipRef.current
    if (!tip) return
    const root = rootRef.current?.getBoundingClientRect()
    const ghost = rootRef.current
      ?.querySelector("[data-drag-ghost]")
      ?.getBoundingClientRect()
    if (!root || !ghost) {
      tip.style.visibility = "hidden"
      return
    }
    tip.style.visibility = "visible"
    tip.style.left = `${ghost.left - root.left + ghost.width / 2}px`
    tip.style.top = `${ghost.top - root.top - 8}px`
  })
  /** Anchor the confirmation to the dashed ghost (the exact drop target). */
  const anchorToGhost = () => {
    const root = rootRef.current?.getBoundingClientRect()
    const ghost = rootRef.current
      ?.querySelector("[data-drag-ghost]")
      ?.getBoundingClientRect()
    if (!root || !ghost) return setAnchor(null)
    const cardW = Math.min(360, root.width)
    const above = ghost.bottom + 250 > window.innerHeight && ghost.top - 250 > 0
    setAnchor({
      left: Math.min(
        Math.max(0, ghost.left - root.left - 8),
        root.width - cardW
      ),
      top: above ? ghost.top - root.top - 10 : ghost.bottom - root.top + 10,
      above,
    })
  }
  const [announce, setAnnounce] = useState("")
  const justDragged = useRef(false)
  const dragRef = useRef<DragState | null>(null)
  useEffect(() => {
    dragRef.current = drag
  })
  const people = data.people
  const personRows = shown.map((r) => r.id)

  /** Working day under a pointer x, from the axis geometry. */
  const dayAt = (clientX: number) => {
    const { ext: e, col: c, shift: sh } = live.current
    const left = axisEl.current?.getBoundingClientRect().left ?? 0
    const i = Math.floor((clientX - left + sh) / Math.max(1, c))
    return e[Math.min(e.length - 1, Math.max(0, i))]
  }
  const rowAt = (x: number, y: number) =>
    document
      .elementFromPoint(x, y)
      ?.closest("[data-gantt-row]")
      ?.getAttribute("data-gantt-row") ?? undefined

  const describe = (d: DragState): DragState => {
    if (d.kind === "job") {
      const ops = data.jobs[d.jobId]
        ? Object.values(data.ops).filter(
            (o) =>
              o.jobId === d.jobId && o.bookings.length && o.state !== "done"
          )
        : []
      const first = ops.map((o) => o.bookings[0].day).sort()[0]
      const start = first ? addWorkingDays(first, d.delta) : TODAY
      const refused = start < TODAY
      return {
        ...d,
        refused,
        note: refused
          ? "Before today: not a target"
          : `Job ${d.jobId} starts ${fmtDayNc(start)}`,
      }
    }
    const op = data.ops[d.opId]
    const person =
      spec.groupBy === "person" && d.row !== d.fromRow
        ? d.row === "unassigned"
          ? undefined
          : d.row
        : op.personId
    let refused = d.day < TODAY
    let note = refused ? "Before today: not a target" : fmtDayNc(d.day)
    if (
      !refused &&
      spec.groupBy === "person" &&
      d.row !== d.fromRow &&
      person
    ) {
      const p = people.find((x) => x.id === person)
      if (!p?.stations.includes(op.station)) {
        refused = true
        note = `${p?.name.split(" ")[0] ?? person} isn't qualified for ${op.name}`
      } else note = `${p.name.split(" ")[0]} · ${fmtDayNc(d.day)}`
    }
    return { ...d, refused, note }
  }

  const blocked = () => {
    if (preview?.status === "open") {
      toast("Finish the open preview first")
      return true
    }
    return false
  }

  const drop = (d: DragState) => {
    anchorToGhost()
    setDrag(null)
    if (d.kind === "job") {
      const p = previewJobShift(data, d.jobId, d.delta)
      setPreview({
        ...p,
        status: "open",
        action: `Dragged job ${d.jobId} by ${d.delta > 0 ? "+" : ""}${d.delta} working day(s)`,
      })
      setAnnounce(
        `${p.title}. ${p.refused ?? p.finish?.text ?? ""}. Press Enter to apply, Escape to cancel.`
      )
      return
    }
    const op = data.ops[d.opId]
    const toPerson =
      spec.groupBy === "person" && d.row !== d.fromRow
        ? d.row === "unassigned"
          ? null
          : d.row
        : undefined
    const p = previewMove(data, d.opId, d.day, toPerson)
    setPreview({
      ...p,
      status: "open",
      action: `Dragged ${op.name} (Job ${op.jobId}) to ${fmtDayNc(d.day)}`,
    })
    setAnnounce(
      `${p.title}. ${p.refused ?? p.finish?.text ?? ""}. Press Enter to apply, Escape to cancel.`
    )
  }

  /** Pointer drag for a bar (kind "bar") or a whole job by its grip (kind "job"). */
  const startPointerDrag = (e: React.PointerEvent, initial: DragState) => {
    if (!draggable || e.button !== 0 || e.altKey) return
    if (blocked()) return
    const startX = e.clientX
    const startY = e.clientY
    const touch = e.pointerType === "touch"
    const anchor = dayAt(startX)
    let started = false
    let last = { x: startX, y: startY }
    let autopan = 0
    let hold: ReturnType<typeof setTimeout> | undefined

    const update = () => {
      const cur = dragRef.current
      if (!cur) return
      const at = dayAt(last.x)
      if (cur.kind === "bar") {
        const op = data.ops[cur.opId]
        const grab = workdayDiff(op.bookings[0].day, anchor)
        const day = addWorkingDays(at, -grab)
        const row =
          spec.groupBy === "person"
            ? (rowAt(last.x, last.y) ?? cur.row)
            : cur.fromRow
        setDrag(describe({ ...cur, day, row }))
      } else {
        setDrag(describe({ ...cur, delta: workdayDiff(anchor, at) }))
      }
    }
    const edgeLoop = () => {
      const r = axisEl.current?.getBoundingClientRect()
      if (r && dragRef.current) {
        const edge = 32
        const speed =
          last.x < r.left + edge
            ? -(r.left + edge - last.x) / 3
            : last.x > r.right - edge
              ? (last.x - (r.right - edge)) / 3
              : 0
        if (speed) {
          panPx(Math.max(-14, Math.min(14, speed)))
          update()
        }
      }
      autopan = requestAnimationFrame(edgeLoop)
    }
    const begin = () => {
      started = true
      setDrag(describe(initial))
      setAnnounce(
        initial.kind === "bar"
          ? `Picked up ${data.ops[initial.opId].name}. Move, then release to preview.`
          : `Picked up job ${initial.jobId}. Move, then release to preview.`
      )
      autopan = requestAnimationFrame(edgeLoop)
      document.body.style.cursor = "grabbing"
    }
    const cleanup = () => {
      clearTimeout(hold)
      cancelAnimationFrame(autopan)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onCancel)
      window.removeEventListener("keydown", onEsc)
      document.body.style.cursor = ""
    }
    const onMove = (ev: PointerEvent) => {
      last = { x: ev.clientX, y: ev.clientY }
      if (!started) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 4) {
          if (touch) return cleanup() // a moving finger before the long-press is a scroll
          begin()
        } else return
      }
      ev.preventDefault()
      update()
    }
    const onUp = () => {
      cleanup()
      if (!started) return
      justDragged.current = true
      setTimeout(() => (justDragged.current = false), 0)
      const cur = dragRef.current
      if (!cur) return
      // Dropping where it started cancels.
      const same =
        cur.kind === "job"
          ? cur.delta === 0
          : cur.day === data.ops[cur.opId].bookings[0].day &&
            cur.row === cur.fromRow
      if (same) {
        setDrag(null)
        setAnnounce("Cancelled.")
      } else drop(cur)
    }
    const onCancel = () => {
      cleanup()
      setDrag(null)
    }
    const onEsc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        cleanup()
        setDrag(null)
        setAnnounce("Cancelled.")
      }
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onCancel)
    window.addEventListener("keydown", onEsc)
    if (touch) hold = setTimeout(begin, 300) // long-press to pick up on touch
  }

  /** Keyboard path: Space picks up, arrows move, Enter previews, Escape cancels. */
  const keyDrag = (e: React.KeyboardEvent, initial: DragState) => {
    if (!draggable) return
    const cur =
      drag &&
      drag.kind === initial.kind &&
      (drag.kind === "bar"
        ? initial.kind === "bar" && drag.opId === initial.opId
        : initial.kind === "job" && drag.jobId === initial.jobId)
        ? drag
        : null
    if (!cur) {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault()
        e.stopPropagation()
        if (blocked()) return
        const d = describe(initial)
        setDrag(d)
        setAnnounce(
          `Picked up ${initial.kind === "bar" ? data.ops[initial.opId].name : `job ${initial.jobId}`}. ${d.note}. Arrow keys move, Enter to preview, Escape to cancel.`
        )
      }
      return
    }
    const k = e.key
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Enter",
        "Escape",
        " ",
      ].includes(k)
    )
      return
    e.preventDefault()
    e.stopPropagation()
    if (k === "Escape") {
      setDrag(null)
      setAnnounce("Cancelled.")
      return
    }
    if (k === "Enter" || k === " ") {
      drop(cur)
      return
    }
    const by =
      (k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0) *
      (e.shiftKey ? 5 : 1)
    let next: DragState = cur
    if (cur.kind === "bar") {
      let row = cur.row
      if ((k === "ArrowUp" || k === "ArrowDown") && spec.groupBy === "person") {
        const i = personRows.indexOf(row)
        row =
          personRows[
            Math.min(
              personRows.length - 1,
              Math.max(0, i + (k === "ArrowUp" ? -1 : 1))
            )
          ] ?? row
      }
      next = describe({
        ...cur,
        day: by ? addWorkingDays(cur.day, by) : cur.day,
        row,
      })
      // Keep the target on screen.
      const { days: vis, col: c } = live.current
      if (
        next.kind === "bar" &&
        (next.day < vis[0] || next.day > vis[vis.length - 1])
      )
        glide(by * c)
    } else {
      next = describe({ ...cur, delta: cur.delta + by })
    }
    setDrag(next)
    setAnnounce(next.note ?? "")
  }

  /* ─────────────── Drag to reorder rows ─────────────── */
  const [lift, setLift] = useState<Lift | null>(null)
  const rowName = (id: string) =>
    spec.groupBy === "job"
      ? `job ${id}`
      : (rows.find((r) => r.id === id)?.label ?? id)

  const moveRow = (id: string, to: number) => {
    const ids = rows.map((r) => r.id)
    const from = ids.indexOf(id)
    if (from === -1 || to === from || to < 0 || to >= ids.length) return
    ids.splice(from, 1)
    ids.splice(to, 0, id)
    setOrders((o) => ({ ...o, [spec.groupBy]: ids }))
    onReorder?.(spec.groupBy, ids)
    setAnnounce(`Moved ${rowName(id)} to row ${to + 1} of ${ids.length}.`)
  }

  /** Follow the pointer vertically; other rows slide aside to show where it lands. */
  const startRowDrag = (startY: number, id: string) => {
    const root = rootRef.current
    if (!root) return
    const els = [...root.querySelectorAll<HTMLElement>("[data-row-key]")]
    const from = els.findIndex((el) => el.dataset.rowKey === id)
    if (from === -1) return
    const tops = els.map((el) => el.offsetTop)
    const hs = els.map((el) => el.offsetHeight)
    const sc = scrollParent(root)
    const s0 = sc?.scrollTop ?? 0
    let y = startY
    let raf = 0
    let cur: Lift = { id, dy: 0, from, to: from, h: hs[from] }

    const compute = () => {
      const dy = y - startY + ((sc?.scrollTop ?? 0) - s0)
      const mid = tops[from] + hs[from] / 2 + dy
      let to = 0
      for (let j = 0; j < els.length; j++)
        if (j !== from && tops[j] + hs[j] / 2 < mid) to++
      cur = { ...cur, dy, to }
      setLift(cur)
    }
    // Scroll the pane when the row is held near its edges (below the sticky bars).
    const edgeLoop = () => {
      if (sc) {
        const r = sc.getBoundingClientRect()
        const bar = root
          .querySelector("[data-gantt-toolbar]")
          ?.getBoundingClientRect()
        const top = Math.max(
          r.top,
          bar && bar.top <= r.top + 140 ? bar.bottom : r.top
        )
        const edge = 48
        const speed =
          y < top + edge
            ? -(top + edge - y) / 4
            : y > r.bottom - edge
              ? (y - (r.bottom - edge)) / 4
              : 0
        if (speed) {
          sc.scrollTop += Math.max(-16, Math.min(16, speed))
          compute()
        }
      }
      raf = requestAnimationFrame(edgeLoop)
    }
    const cleanup = () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onCancel)
      window.removeEventListener("keydown", onEsc)
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
    }
    const onMove = (ev: PointerEvent) => {
      ev.preventDefault()
      y = ev.clientY
      compute()
    }
    const onUp = () => {
      cleanup()
      setLift(null)
      if (cur.to !== cur.from) moveRow(id, cur.to)
    }
    const onCancel = () => {
      cleanup()
      setLift(null)
    }
    const onEsc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return
      cleanup()
      setLift(null)
      setAnnounce("Cancelled.")
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onCancel)
    window.addEventListener("keydown", onEsc)
    const pickUp = () => {
      document.body.style.cursor = "grabbing"
      document.body.style.userSelect = "none"
      raf = requestAnimationFrame(edgeLoop)
      compute()
    }
    pickUp()
  }

  /**
   * The row grip. The first few pixels decide the gesture: up or down reorders the
   * row; sideways (job rows only) moves the whole job in time.
   */
  const gripDown = (e: React.PointerEvent, id: string) => {
    if (!draggable || e.button !== 0) return
    if (e.pointerType === "touch") {
      // Touch keeps the long-press time drag; rows reorder with a mouse or the keyboard.
      if (spec.groupBy === "job")
        startPointerDrag(e, { kind: "job", jobId: id, delta: 0 })
      return
    }
    const sx = e.clientX
    const sy = e.clientY
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - sx
      const dy = ev.clientY - sy
      if (Math.hypot(dx, dy) <= 4) return
      off()
      if (spec.groupBy === "job" && Math.abs(dx) > Math.abs(dy))
        startPointerDrag(e, { kind: "job", jobId: id, delta: 0 })
      else startRowDrag(sy, id)
    }
    const off = () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", off)
      window.removeEventListener("pointercancel", off)
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", off)
    window.addEventListener("pointercancel", off)
  }

  /** Keyboard: ↑/↓ reorder the row; Space starts the time drag on job rows. */
  const gripKey = (e: React.KeyboardEvent, id: string) => {
    const jobDragging = drag?.kind === "job" && drag.jobId === id
    if (!jobDragging && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault()
      e.stopPropagation()
      const i = rows.findIndex((r) => r.id === id)
      moveRow(id, i + (e.key === "ArrowUp" ? -1 : 1))
      return
    }
    if (spec.groupBy === "job") keyDrag(e, { kind: "job", jobId: id, delta: 0 })
  }

  /** Where each shown row sits while one is being lifted. */
  const liftFor = (i: number, id: string) => {
    if (!lift) return undefined
    if (id === lift.id) return { offset: lift.dy, lifted: true }
    const { from, to, h } = lift
    const offset =
      from < to && i > from && i <= to
        ? -h
        : to < from && i >= to && i < from
          ? h
          : 0
    return { offset, lifted: false }
  }

  const dnd: Dnd = {
    enabled: draggable,
    drag,
    barDown: (e, b, rowId) =>
      startPointerDrag(e, {
        kind: "bar",
        opId: b.op.id,
        fromRow: rowId,
        row: rowId,
        day: b.start,
        span: Math.max(1, idx(b.end) - idx(b.start) + 1),
      }),
    barKey: (e, b, rowId) =>
      keyDrag(e, {
        kind: "bar",
        opId: b.op.id,
        fromRow: rowId,
        row: rowId,
        day: b.start,
        span: Math.max(1, idx(b.end) - idx(b.start) + 1),
      }),
    gripDown,
    gripKey,
    consumeClick: () => justDragged.current,
    // While a confirmation is open, show where each moved step would land.
    proposed:
      preview?.status === "open"
        ? Object.fromEntries(
            preview.changes.flatMap((c) =>
              c.kind === "move" ? [[c.opId, c.to]] : []
            )
          )
        : {},
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const k = e.key
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault()
      step(k === "ArrowLeft" ? -1 : 1, e.shiftKey)
    } else if (k === "+" || k === "=") {
      zoomBy(1, days)
    } else if (k === "-" || k === "_") {
      zoomBy(-1, days)
    } else if (k === "t" || k === "T") {
      goToday()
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
      ref={rootRef}
      className="relative flex flex-col gap-3"
      style={
        {
          "--gantt-surface": surface,
          "--gantt-bg": surface,
        } as React.CSSProperties
      }
    >
      {/* A fixed-window preview in chat is a picture of the change, not a tool. */}
      {!(place !== "board" && spec.window) && (
        <Toolbar
          view={{ ...view, span }}
          days={days}
          setView={(next) => {
            setDensity(null)
            setView(next)
          }}
          density={density}
          onWidth={pickWidth}
          onZoom={(dir) => zoomBy(dir)}
          place={place}
          onStep={(dir) => step(dir)}
          onToday={goToday}
        />
      )}

      <div
        ref={setTimeline}
        tabIndex={0}
        role="group"
        aria-label={`Timeline, ${fmtPeriod(days[0], days[days.length - 1])}. Arrow keys move, plus and minus zoom, T jumps to today.`}
        aria-keyshortcuts="ArrowLeft ArrowRight + - T"
        onKeyDown={onKeyDown}
        // isolate: the rows' own z-indexes stay inside the timeline, so labels and
        // markers scroll under the sticky header and toolbar instead of over them.
        className="isolate -mx-1 rounded-xl px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <div>
          <TimeAxis
            days={ext}
            visible={days}
            col={col}
            shift={shift}
            axisRef={setAxis}
            labelW={labelW}
            corner={
              rows.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setFolded(allFolded ? [] : rows.map((r) => r.id))
                  }
                  aria-expanded={!allFolded}
                  className="flex h-6 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <IconChevronDown
                    aria-hidden
                    className={cn(
                      "size-3.5 transition-transform duration-150 ease-out motion-reduce:transition-none",
                      allFolded && "-rotate-90"
                    )}
                  />
                  {allFolded ? "Expand all" : "Collapse all"}
                </button>
              )
            }
          />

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
            shown.map((row, i) => (
              <GanttRowView
                key={row.id}
                lift={liftFor(i, row.id)}
                row={row}
                days={ext}
                visible={days}
                col={col}
                shift={shift}
                idx={idx}
                data={data}
                uid={uid}
                groupBy={spec.groupBy}
                onAsk={(t) => send(t)}
                dnd={dnd}
                labelW={labelW}
                collapsed={folded.has(row.id)}
                onToggle={() => toggleGroup(row.id)}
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

      {preview && (
        <div
          className={cn(
            anchor ? "absolute z-50 w-[min(360px,100%)]" : "contents"
          )}
          style={
            anchor
              ? {
                  left: anchor.left,
                  top: anchor.top,
                  transform: anchor.above ? "translateY(-100%)" : undefined,
                }
              : undefined
          }
        >
          <GanttPreview
            floating={!!anchor}
            origin={anchor?.above ? "bottom" : "top"}
            preview={preview}
            onApply={() => {
              const logId = applyMove(
                preview.title,
                preview.changes,
                preview.action
              )
              setPreview({ ...preview, status: "done", logId })
              setAnnounce(`Done: ${preview.title}.`)
            }}
            onCancel={() => {
              setPreview(null)
              timeline?.focus()
            }}
            onUndo={() => {
              if (preview.logId) undo(preview.logId)
              setPreview({ ...preview, status: "undone" })
              setAnnounce("Undone.")
            }}
          />
        </div>
      )}

      {drag && (
        <div
          ref={tipRef}
          aria-hidden
          className={cn(
            "pointer-events-none invisible absolute z-50 -translate-x-1/2 -translate-y-full rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-[0_4px_12px_-2px_rgb(0_0_0/0.18)]",
            drag.refused ? "bg-bad text-white" : "bg-foreground text-background"
          )}
        >
          {drag.note}
          <span
            className={cn(
              "absolute top-full left-1/2 size-2 -translate-x-1/2 -translate-y-1 rotate-45 rounded-[1px]",
              drag.refused ? "bg-bad" : "bg-foreground"
            )}
          />
        </div>
      )}

      <span className="sr-only" aria-live="assertive">
        {announce}
      </span>

      {place === "board" && <Legend flags={flags} draggable={draggable} />}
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
  density,
  onWidth,
  onZoom,
  place,
  onStep,
  onToday,
}: {
  view: View
  days: ISODate[]
  setView: React.Dispatch<React.SetStateAction<View>>
  density: Density | null
  onWidth: (d: Density) => void
  onZoom: (dir: 1 | -1) => void
  place: Place
  onStep: (dir: 1 | -1) => void
  onToday: () => void
}) {
  const showsToday = days.includes(TODAY)
  const canIn = view.span > ZOOMS[0]
  const canOut = view.span < ZOOMS[ZOOMS.length - 1]
  return (
    <div
      className={cn(
        // A control strip across the full width of the card, ruled above and below.
        "@container/gtb flex flex-wrap items-center gap-2 border-y border-foreground/[0.06] py-2",
        place === "board" ? "-mx-5 px-5" : "-mx-4 px-4",
        // On the board it pins right under the widget's sticky header (h-16).
        place === "board" && "sticky top-16 z-30 bg-card"
      )}
      data-gantt-toolbar
    >
      <div className="flex items-center rounded-full bg-foreground/[0.05] p-0.5">
        <Tip tip="Earlier (←, Shift ← for a page)">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Earlier"
            onClick={() => onStep(-1)}
          >
            <IconChevronLeft />
          </Button>
        </Tip>
        <Tip tip="Jump to this week (T)">
          <Button
            variant="ghost"
            size="sm"
            className={cn("px-2.5", showsToday && "text-muted-foreground")}
            onClick={onToday}
          >
            Today
          </Button>
        </Tip>
        <Tip tip="Later (→, Shift → for a page)">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Later"
            onClick={() => onStep(1)}
          >
            <IconChevronRight />
          </Button>
        </Tip>
      </div>

      <PeriodPicker days={days} setView={setView} />

      <span className="flex-1" />

      {/* Column width. Wide toolbar: named widths; narrow: zoom icons.
          ⌘-scroll and the +/− keys still step through finer zoom levels. */}
      {!density && (
        <span className="hidden text-xs text-muted-foreground tabular @[560px]/gtb:inline">
          Custom · {zoomLabel(view.span)}
        </span>
      )}
      <div
        role="radiogroup"
        aria-label="Column width"
        className="hidden items-center rounded-full bg-foreground/[0.05] p-0.5 @[560px]/gtb:flex"
      >
        {WIDTHS.map((d) => {
          const on = density === d.key
          return (
            <Tip key={d.key} tip={`${d.w} px per day`}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onWidth(d.key)}
                className={cn(
                  "h-7 rounded-full px-3 text-xs font-medium transition-[background-color,color,box-shadow] duration-150 ease-out",
                  on
                    ? "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)] dark:bg-muted"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {d.label}
              </button>
            </Tip>
          )
        })}
      </div>
      <div className="flex items-center rounded-full bg-foreground/[0.05] p-0.5 @[560px]/gtb:hidden">
        <Tip tip="Zoom out (−, or ⌘ scroll)">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom out"
            disabled={!canOut}
            onClick={() => onZoom(-1)}
          >
            <IconZoomOut />
          </Button>
        </Tip>
        <span
          className="min-w-[4.25rem] text-center text-xs text-muted-foreground tabular"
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
            onClick={() => onZoom(1)}
          >
            <IconZoomIn />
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
      <PopoverContent
        align="start"
        className="w-auto flex-row gap-0 p-1.5 max-sm:flex-col"
      >
        <div className="flex w-36 flex-col gap-0.5 max-sm:w-full">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => apply(p.view())}
              className="rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-foreground/[0.05]"
            >
              {p.label}
            </button>
          ))}
        </div>
        <Separator
          orientation="vertical"
          className="mx-1.5 self-stretch max-sm:hidden"
        />
        <form
          className="flex flex-col gap-3 p-1.5"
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
          <Calendar
            mode="range"
            selected={{
              from: from ? isoToDate(from) : undefined,
              to: to ? isoToDate(to) : undefined,
            }}
            defaultMonth={from ? isoToDate(from) : undefined}
            onSelect={(r) => {
              setFrom(r?.from ? dateToIso(r.from) : "")
              setTo(r?.to ? dateToIso(r.to) : "")
            }}
            {...calendarDefaults}
            className="mx-auto p-0"
          />
          <Button type="submit" size="sm" disabled={!valid}>
            {valid ? `Show ${fmtPeriod(from, to)}` : "Pick an end date"}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}

/* ───────────────────────── Time axis ───────────────────────── */

function TimeAxis({
  days,
  visible,
  col,
  shift,
  axisRef,
  labelW,
  corner,
}: {
  days: ISODate[]
  visible: ISODate[]
  col: number
  shift: number
  axisRef: (el: HTMLDivElement | null) => void
  labelW: number
  /** Sits over the name column, e.g. Collapse all. */
  corner?: React.ReactNode
}) {
  // Density: full "Mon 7" when there is room, the day number when tight, Mondays only when zoomed far out.
  const mode = col >= 52 ? "full" : col >= 22 ? "num" : "mondays"
  const viewW = visible.length * col
  // The current month stays pinned at the left (like a sticky header); later months
  // appear where they start, unless they would crowd the pinned one or the edge.
  const monthStarts = days
    .map((d, i) => ({ d, i, x: i * col - shift }))
    .filter(
      ({ d, i, x }) =>
        i > 0 &&
        d.slice(0, 7) !== days[i - 1].slice(0, 7) &&
        x > 76 &&
        x < viewW - 58
    )
  return (
    <div className="flex border-b border-foreground/[0.06]">
      <div
        style={{ width: labelW }}
        className="flex shrink-0 items-end pb-1.5 pl-1"
      >
        {corner}
      </div>
      <div ref={axisRef} className="relative h-10 flex-1 overflow-hidden">
        <span className="absolute top-0 left-0 z-10 bg-[var(--gantt-surface)] pr-2 text-[11px] font-medium whitespace-nowrap text-foreground/70">
          {monthLabel(visible[0])}
        </span>
        {monthStarts.map(({ d, x }) => (
          <span
            key={d}
            className="absolute top-0 border-l border-foreground/15 pl-1 text-[11px] font-medium whitespace-nowrap text-foreground/70"
            style={{ left: x }}
          >
            {monthLabel(d)}
          </span>
        ))}
        <div
          className="absolute inset-y-0 left-0 will-change-transform"
          style={{
            width: days.length * col,
            transform: `translate3d(${-shift}px,0,0)`,
          }}
        >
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
    </div>
  )
}

/* ───────────────────────── Rows ───────────────────────── */

function GanttRowView({
  row,
  days,
  visible,
  col,
  shift,
  idx,
  data,
  uid,
  groupBy,
  onAsk,
  dnd,
  lift,
  labelW,
  collapsed,
  onToggle,
}: {
  row: GanttRow
  /** Rendered days: the visible window plus a buffer day each side. */
  days: ISODate[]
  /** The days actually on screen. */
  visible: ISODate[]
  col: number
  /** How far the rendered strip is slid left, in px. */
  shift: number
  idx: (d: ISODate) => number
  data: ShopData
  uid: string
  groupBy: "job" | "workCentre" | "person"
  onAsk: (text: string) => void
  dnd: Dnd
  /** Set while a row is being reordered: how far this row is slid, and whether it's the one held. */
  lift?: { offset: number; lifted: boolean }
  labelW: number
  /** Folded to its header and summary strip. */
  collapsed: boolean
  onToggle: () => void
}) {
  const [hot, setHot] = useState<number | null>(null)
  const n = days.length
  const drag = dnd.drag
  const jobDrag = drag?.kind === "job" && drag.jobId === row.id ? drag : null
  const barDrag = drag?.kind === "bar" ? drag : null
  const width = col * n
  const lane = new Map(row.bars.map((b, i) => [b.op.id, i]))
  const lanesH = row.bars.length * LANE
  const markersBelow = row.markers.length > 0
  const v0 = visible[0]
  const v1 = visible[visible.length - 1]
  // Red is spent only when this job is actually late; otherwise its due date is a quiet tick.
  const rowLate = row.bars.some((b) => b.state.late)
  const dueOut =
    row.due && (row.due < v0 ? "before" : row.due > v1 ? "after" : undefined)
  // The bottom line is reserved whenever there could be something on it, so the row
  // keeps its height while due dates and materials slide in and out of view.
  const bodyH = lanesH + 2 + (markersBelow || row.due ? 18 : 0)
  const height = bodyH
  const sparse = col < 22 // far zoomed out: draw week lines only

  const inStrip = (b: GanttBar) => !(b.end < days[0] || b.start > days[n - 1])
  const geo = (b: GanttBar) => {
    const s = Math.max(0, idx(b.start))
    const e = Math.min(n - 1, idx(b.end) === n ? n - 1 : idx(b.end))
    const x = s * col + 2
    const w = Math.max(6, (e - s + 1) * col - 4)
    const y = (lane.get(b.op.id) ?? 0) * LANE + BAR_Y
    return { x, w, y, s, e }
  }

  // Summary strip: the envelope of the group's steps, with hours-weighted progress.
  const env = row.bars.length
    ? {
        start: row.bars.reduce(
          (m, b) => (b.start < m ? b.start : m),
          row.bars[0].start
        ),
        end: row.bars.reduce(
          (m, b) => (b.end > m ? b.end : m),
          row.bars[0].end
        ),
      }
    : null
  const progOps =
    groupBy === "job"
      ? Object.values(data.ops).filter((o) => o.jobId === row.id)
      : row.bars.map((b) => b.op)
  const planned = progOps.reduce((t, o) => t + (o.budget || o.hours), 0)
  const doneH = progOps.reduce(
    (t, o) =>
      t +
      (o.state === "done"
        ? o.budget || o.hours
        : Math.min(o.actual, o.budget || o.hours)),
    0
  )
  const pct = planned > 0 ? Math.round((doneH / planned) * 100) : 0
  const groupLate = row.bars.some(
    (b) => b.state.late || b.state.ooo || b.state.pushed
  )
  const steps = row.bars.length
  const name = groupBy === "job" ? `Job ${row.id}` : row.label
  const scope = groupBy === "job" ? data.jobs[row.id]?.customer : row.sub

  const labelClick = () =>
    groupBy === "job"
      ? onAsk(`Tell me about job ${row.id}`)
      : onAsk(`Show ${row.label}`)

  return (
    <div
      data-row-key={row.id}
      style={
        lift?.offset ? { transform: `translateY(${lift.offset}px)` } : undefined
      }
      className={cn(
        "group/row flex border-b border-foreground/[0.06] bg-[var(--gantt-bg)] last:border-b-0",
        // While reordering, the others glide aside; the held row follows the pointer, raised.
        lift &&
          !lift.lifted &&
          "transition-transform duration-200 ease-out motion-reduce:transition-none",
        lift?.lifted &&
          "relative z-10 rounded-lg shadow-[0_8px_24px_-8px_rgb(0_0_0/0.25)] transition-none [--gantt-bg:var(--gantt-surface)]"
      )}
    >
      {/* Name column: the group's header, then one line per step */}
      <div className="relative shrink-0" style={{ width: labelW }}>
        <div className="relative flex items-center" style={{ height: HEAD }}>
          {dnd.enabled && (
            <button
              type="button"
              aria-label={
                groupBy === "job"
                  ? `Reorder or move job ${row.id}`
                  : `Reorder ${row.label}`
              }
              aria-pressed={!!jobDrag || !!lift?.lifted}
              aria-keyshortcuts={
                groupBy === "job"
                  ? "ArrowUp ArrowDown Space"
                  : "ArrowUp ArrowDown"
              }
              title={
                groupBy === "job"
                  ? "Drag up or down to reorder · sideways to move the whole job in time"
                  : "Drag up or down to reorder"
              }
              onPointerDown={(e) => dnd.gripDown(e, row.id)}
              onKeyDown={(e) => dnd.gripKey(e, row.id)}
              onKeyUp={(e) => e.key === " " && e.preventDefault()}
              className={cn(
                "absolute top-1/2 left-0 flex h-7 w-3.5 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 active:cursor-grabbing [@media(pointer:coarse)]:opacity-100",
                (jobDrag || lift?.lifted) && "opacity-100"
              )}
            >
              <IconGripVertical className="size-3.5" aria-hidden />
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? "Expand" : "Collapse"} ${name}, ${steps} ${steps === 1 ? "step" : "steps"}`}
            className="ml-3.5 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.94]"
          >
            <IconChevronDown
              aria-hidden
              className={cn(
                "size-4 transition-transform duration-150 ease-out motion-reduce:transition-none",
                collapsed && "-rotate-90"
              )}
            />
          </button>
          <button
            type="button"
            onClick={labelClick}
            className="group/label min-w-0 flex-1 truncate py-1 pr-3 pl-1 text-left text-sm"
          >
            <span className="font-medium group-hover/label:underline">
              {name}
            </span>
            {scope && <span className="text-muted-foreground"> · {scope}</span>}
          </button>
        </div>
        {!collapsed &&
          row.bars.map((b, i) => (
            <button
              key={b.op.id}
              type="button"
              onClick={() => onAsk(`Tell me about job ${b.op.jobId}`)}
              onPointerEnter={() => setHot(i)}
              onPointerLeave={() => setHot(null)}
              onFocus={() => setHot(i)}
              onBlur={() => setHot(null)}
              className={cn(
                "flex w-full items-center truncate rounded-l-md pr-3 pl-11 text-left text-[13px] text-foreground/80 transition-colors duration-150 ease-out focus-visible:outline-none",
                hot === i && "bg-foreground/[0.04] text-foreground"
              )}
              style={{ height: LANE }}
            >
              <span className="truncate">
                {b.op.name}
                {groupBy !== "job" && (
                  <span className="text-muted-foreground"> · {b.op.jobId}</span>
                )}
              </span>
            </button>
          ))}
      </div>

      <div
        data-gantt-row={row.id}
        className={cn(
          "relative flex-1 overflow-hidden",
          barDrag &&
            barDrag.row === row.id &&
            barDrag.row !== barDrag.fromRow &&
            "bg-foreground/[0.03]"
        )}
        style={{ height: HEAD + (collapsed ? 0 : bodyH) }}
        onPointerMove={(e) => {
          if (collapsed) return
          const top = e.currentTarget.getBoundingClientRect().top + HEAD
          const i = Math.floor((e.clientY - top) / LANE)
          setHot(i >= 0 && i < row.bars.length ? i : null)
        }}
        onPointerLeave={() => setHot(null)}
      >
        <div
          className="absolute inset-y-0 left-0 will-change-transform"
          style={{ width, transform: `translate3d(${-shift}px,0,0)` }}
        >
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
                  isWeekend(d) && "bg-foreground/[0.03]",
                  d > FIRM_UNTIL && "pattern-hatch"
                )}
                style={{ left: i * col, width: col }}
              />
            )
          })}

          {/* Hovered step: its line lights up across the timeline */}
          {!collapsed && hot !== null && (
            <div
              aria-hidden
              className="absolute inset-x-0 bg-foreground/[0.04]"
              style={{ top: HEAD + hot * LANE, height: LANE }}
            />
          )}

          {/* Summary strip on the header line: first step to last, filled by progress */}
          {env &&
            !(env.end < days[0] || env.start > days[n - 1]) &&
            (() => {
              const s0 = Math.max(0, idx(env.start))
              const e0 = Math.min(
                n - 1,
                idx(env.end) === n ? n - 1 : idx(env.end)
              )
              const x = s0 * col + 2
              const w = Math.max(6, (e0 - s0 + 1) * col - 4)
              const clipL = env.start < days[0]
              const clipR = env.end > days[n - 1]
              const tone = groupLate ? "bg-bad" : "bg-foreground/45"
              const visRight = shift + visible.length * col
              return (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <div
                        className="absolute z-20 flex items-center"
                        style={{
                          left: x,
                          width: w,
                          top: HEAD / 2 - 6,
                          height: 12,
                        }}
                      >
                        <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-foreground/[0.12]">
                          <div
                            className={cn("absolute inset-y-0 left-0", tone)}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {!clipL && (
                          <span
                            aria-hidden
                            className={cn(
                              "absolute left-0 h-3 w-0.5 rounded-full",
                              tone
                            )}
                          />
                        )}
                        {!clipR && (
                          <span
                            aria-hidden
                            className={cn(
                              "absolute right-0 h-3 w-0.5 rounded-full",
                              tone
                            )}
                          />
                        )}
                        {(groupLate || pct > 0) && (
                          <span
                            className={cn(
                              "absolute flex items-center gap-0.5 rounded px-1 text-[11px] leading-4 font-medium whitespace-nowrap tabular",
                              groupLate ? "text-bad" : "text-muted-foreground"
                            )}
                            // After the strip; pinned inside the window when the strip runs off the right.
                            style={{
                              left: Math.min(w + 6, visRight - x - 48),
                              background: "var(--gantt-bg)",
                            }}
                          >
                            {groupLate && (
                              <IconAlertTriangle
                                className="size-3"
                                aria-hidden
                              />
                            )}
                            {pct > 0 && `${pct}%`}
                          </span>
                        )}
                      </div>
                    }
                  />
                  <TooltipContent className="flex-col items-start gap-0">
                    <span className="font-medium">{name}</span>
                    <span>
                      {fmtDay(env.start)}
                      {env.end !== env.start
                        ? ` – ${fmtDay(env.end)}`
                        : ""} · {steps} {steps === 1 ? "step" : "steps"} · {pct}
                      % done
                    </span>
                    {groupLate && <span>Has a step that needs attention</span>}
                  </TooltipContent>
                </Tooltip>
              )
            })()}

          {/* Due line (under bars and labels) */}
          {row.due && !dueOut && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <div
                    className={cn(
                      "absolute inset-y-0 z-10 rounded-full",
                      rowLate ? "w-0.5 bg-bad/80" : "w-px bg-foreground/20"
                    )}
                    style={{
                      left:
                        (idx(row.due) + (days.includes(row.due) ? 1 : 0)) *
                          col -
                        1,
                    }}
                  />
                }
              />
              <TooltipContent>Due {fmtDay(row.due)}</TooltipContent>
            </Tooltip>
          )}

          {!collapsed && (
            <div className="absolute inset-x-0 bottom-0" style={{ top: HEAD }}>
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
                    <path
                      d="M0,0 L6,3 L0,6 z"
                      className="fill-muted-foreground/80"
                    />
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
                      .filter((p) => inStrip(p) && inStrip(b))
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
                            // Ordinary links appear for the row in hand; a broken order always shows.
                            className={
                              ooo
                                ? "stroke-bad"
                                : "stroke-muted-foreground/60 opacity-0 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100"
                            }
                            markerEnd={`url(#${ooo ? "arr-bad" : "arr"}-${uid})`}
                          />
                        )
                      })
                  )}
                {row.markers.map((m) => {
                  const bar = row.bars.find((b) => b.op.id === m.opId)
                  const i = idx(m.day)
                  if (!bar || !inStrip(bar) || i >= n || m.day < days[0])
                    return null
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
                      className={
                        m.late ? "stroke-bad" : "stroke-muted-foreground"
                      }
                    />
                  )
                })}
              </svg>

              {/* Bars */}
              {row.bars.map((b) => {
                if (b.end < days[0] || b.start > days[n - 1]) return null
                const g = geo(b)
                const st = b.state
                const iconsW =
                  (st.late ? 14 : 0) + (st.ooo ? 14 : 0) + (st.hold ? 14 : 0)
                // The name always lives in the bar, cut with an ellipsis when short; the
                // tooltip carries the full name. Only slivers too thin for text stay bare.
                const inside = g.w >= iconsW + 28
                const clipL = b.start < days[0]
                const clipR = b.end > days[n - 1]
                return (
                  <Tooltip key={b.op.id}>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          onClick={() => {
                            if (dnd.consumeClick()) return
                            onAsk(`Tell me about job ${b.op.jobId}`)
                          }}
                          onPointerDown={(e) => dnd.barDown(e, b, row.id)}
                          onKeyDown={(e) => dnd.barKey(e, b, row.id)}
                          onKeyUp={(e) => e.key === " " && e.preventDefault()}
                          aria-roledescription={
                            dnd.enabled ? "draggable step" : undefined
                          }
                          aria-pressed={
                            dnd.enabled ? barDrag?.opId === b.op.id : undefined
                          }
                          aria-label={`${b.op.name}, Job ${b.op.jobId}, ${fmtDay(b.start)}${st.late ? ", past due date" : ""}${dnd.enabled ? ". Press Space to move" : ""}`}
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
                            clipR && "rounded-r-none",
                            dnd.enabled &&
                              "cursor-grab touch-pan-y active:cursor-grabbing",
                            ((barDrag && barDrag.opId === b.op.id) ||
                              jobDrag) &&
                              "opacity-25",
                            dnd.proposed[b.op.id] && "opacity-45"
                          )}
                          style={{
                            left: g.x,
                            width: g.w,
                            top: g.y,
                            height: BAR,
                          }}
                        >
                          {st.late && (
                            <IconAlertTriangle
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
                          {inside && (
                            <span className="min-w-0 truncate">{b.label}</span>
                          )}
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

              {/* Drag ghost: a dashed outline where the step would go, with a label that follows */}
              {barDrag &&
                barDrag.row === row.id &&
                (() => {
                  const i = idx(barDrag.day)
                  if (i >= n || barDrag.day < days[0]) return null
                  const own = row.bars.find((b) => b.op.id === barDrag.opId)
                  const y = own
                    ? (lane.get(own.op.id) ?? 0) * LANE + BAR_Y
                    : BAR_Y
                  const x = i * col + 2
                  const w = Math.max(10, barDrag.span * col - 4)
                  return (
                    <>
                      <span
                        aria-hidden
                        className={cn(
                          "pointer-events-none absolute z-40 rounded-md border-2 border-dashed",
                          barDrag.refused
                            ? "border-bad bg-bad/10"
                            : "border-foreground/60 bg-foreground/[0.06]"
                        )}
                        data-drag-ghost=""
                        style={{ left: x, width: w, top: y, height: BAR }}
                      />
                    </>
                  )
                })()}
              {jobDrag &&
                row.bars.map((b, k) => {
                  if (!inStrip(b)) return null
                  const g = geo(b)
                  const ns = addWorkingDays(b.start, jobDrag.delta)
                  const i = idx(ns)
                  if (i >= n || ns < days[0]) return null
                  const x = i * col + 2
                  return (
                    <span key={`ghost-${b.op.id}`}>
                      <span
                        aria-hidden
                        className={cn(
                          "pointer-events-none absolute z-40 rounded-md border-2 border-dashed",
                          jobDrag.refused
                            ? "border-bad bg-bad/10"
                            : "border-foreground/60 bg-foreground/[0.06]"
                        )}
                        data-drag-ghost={k === 0 ? "" : undefined}
                        style={{ left: x, width: g.w, top: g.y, height: BAR }}
                      />
                    </span>
                  )
                })}

              {/* Proposed: where a pending confirmation would put each step */}
              {row.bars.map((b) => {
                const to = dnd.proposed[b.op.id]
                if (!to) return null
                const i = idx(to)
                if (i >= n || to < days[0]) return null
                const g = geo(b)
                return (
                  <span
                    key={`proposed-${b.op.id}`}
                    aria-hidden
                    className="pointer-events-none absolute z-40 rounded-md border-2 border-dashed border-foreground/70 bg-foreground/[0.07]"
                    style={{
                      left: i * col + 2,
                      width: g.w,
                      top: g.y,
                      height: BAR,
                    }}
                  />
                )
              })}

              {/* Material markers, on their own line under the bars */}
              {row.markers.map((m) => {
                const i = idx(m.day)
                const y = lanesH + 8
                if (m.day < v0 || m.day > v1) return null // pinned to the edge below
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
            </div>
          )}
        </div>

        {/* Things outside the window, pinned to its edges on the bottom line */}
        {!collapsed &&
          row.markers
            .filter((m) => m.day < v0 || m.day > v1)
            .map((m) => {
              const after = m.day > v1
              return (
                <span
                  key={m.name}
                  className="absolute z-30 flex items-center gap-1 rounded px-1 text-[11px] whitespace-nowrap text-muted-foreground"
                  style={{
                    top: HEAD + lanesH + 1,
                    background: "var(--gantt-bg)",
                    ...(after
                      ? { right: dueOut === "after" ? 136 : 4 }
                      : { left: dueOut === "before" ? 136 : 4 }),
                  }}
                >
                  {!after && "← "}
                  <IconPackage className="size-3" aria-hidden /> {m.name}{" "}
                  {fmtDayNc(m.day)}
                  {after && " →"}
                </span>
              )
            })}
        {dueOut && (
          <span
            className={cn(
              "absolute z-30 rounded px-1 text-xs whitespace-nowrap",
              rowLate ? "text-bad" : "text-muted-foreground",
              dueOut === "after" ? "right-0" : "left-0"
            )}
            style={{
              top: collapsed ? HEAD / 2 - 8 : HEAD + lanesH + 1,
              background: "var(--gantt-bg)",
            }}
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
  draggable,
}: {
  flags: { ooo: boolean; hold: boolean; material: boolean; tentative: boolean }
  draggable?: boolean
}) {
  const item = (swatch: React.ReactNode, label: string) => (
    <span className="flex items-center gap-1.5">
      {swatch}
      {label}
    </span>
  )
  const dot = "inline-block size-2.5 rounded-full"
  // Needed once, then it's noise: the legend folds behind a quiet toggle.
  const [open, setOpen] = useState(false)
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className="flex items-center gap-1 self-start rounded text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <IconInfoCircle className="size-3.5" aria-hidden />
        Legend
      </button>
    )
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-expanded
        className="flex items-center gap-1 rounded text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <IconInfoCircle className="size-3.5" aria-hidden />
        Legend
      </button>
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
          <span className="inline-block h-2.5 w-4 rounded-sm bg-scheduled shadow-[inset_3px_0_0_var(--bad)]" />,
          "out of order: starts before a step it waits for ends"
        )}
      {flags.tentative &&
        item(
          <span className={cn(dot, "rounded-sm pattern-hatch")} />,
          "tentative (past the 2-week firm horizon)"
        )}
      <span className="ml-auto hidden text-muted-foreground/70 @[640px]:inline">
        {draggable ? "Drag a bar to move it · " : ""}Shift-scroll to move ·
        ⌘-scroll to zoom
      </span>
    </div>
  )
}
