/**
 * Timeline viewport for the Gantt: which working days are on screen, how far
 * we are zoomed, and how to step, zoom and jump.
 */
import {
  addDays,
  addWorkingDays,
  isWeekend,
  rangeBounds,
  startOfWeek,
  TODAY,
  workingDaysBetween,
  type ISODate,
  type RangeKey,
} from "./dates"
import type { ShopData } from "./types"

/** Zoom steps, in working days on screen. */
export const ZOOMS = [5, 10, 15, 20, 30, 45, 65] as const

export const zoomLabel = (span: number) =>
  span % 5 === 0 ? `${span / 5} week${span === 5 ? "" : "s"}` : `${span} days`

export type View = { start: ISODate; span: number }

export const toWorkday = (d: ISODate) => {
  let x = d
  while (isWeekend(x)) x = addDays(x, 1)
  return x
}

/** Working days from `start` (plus booked weekend days in between), `span` working days long. */
export function viewWindow(data: ShopData, view: View): ISODate[] {
  const booked = new Set(
    Object.values(data.ops).flatMap((o) => o.bookings.map((b) => b.day))
  )
  const out: ISODate[] = []
  let worked = 0
  for (let d = view.start; worked < view.span; d = addDays(d, 1)) {
    if (!isWeekend(d)) {
      out.push(d)
      worked++
    } else if (booked.has(d)) out.push(d)
  }
  return out
}

export function initialView(
  range: RangeKey,
  window?: { from: ISODate; to: ISODate }
): View {
  const [from, to] = window ? [window.from, window.to] : rangeBounds(range)
  const start = toWorkday(from)
  const span = Math.max(1, workingDaysBetween(start, to).length)
  return { start, span }
}

/** Next zoom level: +1 zooms in (fewer days), −1 zooms out (more days). */
export function zoomStep(span: number, dir: 1 | -1): number {
  if (dir > 0) return [...ZOOMS].reverse().find((z) => z < span) ?? ZOOMS[0]
  return ZOOMS.find((z) => z > span) ?? ZOOMS[ZOOMS.length - 1]
}

/** Zoom around the middle of what is on screen. */
export function zoomAround(view: View, days: ISODate[], span: number): View {
  const center = days[Math.floor(days.length / 2)] ?? view.start
  const start = toWorkday(addWorkingDays(center, -Math.floor(span / 2)))
  return { start, span }
}

export const pan = (view: View, workDays: number): View => ({
  ...view,
  start: toWorkday(addWorkingDays(view.start, workDays)),
})

/** Bring today on screen, starting from this week's Monday. */
export const toToday = (view: View): View => ({
  ...view,
  start: startOfWeek(TODAY),
})

export const PRESETS: { label: string; view: () => View }[] = [
  { label: "This week", view: () => ({ start: startOfWeek(TODAY), span: 5 }) },
  {
    label: "Next week",
    view: () => ({ start: addDays(startOfWeek(TODAY), 7), span: 5 }),
  },
  {
    label: "Next 2 weeks",
    view: () => ({ start: startOfWeek(TODAY), span: 10 }),
  },
  {
    label: "Next 4 weeks",
    view: () => ({ start: startOfWeek(TODAY), span: 20 }),
  },
  {
    label: "Next 3 months",
    view: () => ({ start: startOfWeek(TODAY), span: 65 }),
  },
  {
    label: "Last 2 weeks",
    view: () => ({ start: addDays(startOfWeek(TODAY), -14), span: 10 }),
  },
]

const MON = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]
const parts = (d: ISODate) => {
  const [y, m, dd] = d.split("-").map(Number)
  return { y, m: MON[m - 1], d: dd }
}

/** "7 – 18 Dec 2026", "28 Dec 2026 – 8 Jan 2027" */
export function fmtPeriod(from: ISODate, to: ISODate) {
  const a = parts(from)
  const b = parts(to)
  if (a.y !== b.y) return `${a.d} ${a.m} ${a.y} – ${b.d} ${b.m} ${b.y}`
  if (a.m !== b.m) return `${a.d} ${a.m} – ${b.d} ${b.m} ${b.y}`
  return `${a.d} – ${b.d} ${b.m} ${b.y}`
}

export const monthLabel = (d: ISODate) => {
  const p = parts(d)
  return `${p.m} ${p.y}`
}
export const dayNum = (d: ISODate) => parts(d).d
