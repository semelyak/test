/** Dates are ISO day strings ("2026-12-07") in the shop's time zone. */
export type ISODate = string

/** The prototype's "today" (matches the client's screenshots). */
export const TODAY: ISODate = "2026-12-07"

const DAY_MS = 86_400_000
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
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

function toUTC(d: ISODate) {
  const [y, m, dd] = d.split("-").map(Number)
  return Date.UTC(y, m - 1, dd)
}
function fromUTC(t: number): ISODate {
  return new Date(t).toISOString().slice(0, 10)
}

export const addDays = (d: ISODate, n: number) => fromUTC(toUTC(d) + n * DAY_MS)
export const diffDays = (a: ISODate, b: ISODate) =>
  Math.round((toUTC(a) - toUTC(b)) / DAY_MS)
export const dow = (d: ISODate) => new Date(toUTC(d)).getUTCDay()
export const isWeekend = (d: ISODate) => dow(d) === 0 || dow(d) === 6
export const minDate = (a: ISODate, b: ISODate) => (a < b ? a : b)
export const maxDate = (a: ISODate, b: ISODate) => (a > b ? a : b)

export function startOfWeek(d: ISODate) {
  const w = dow(d)
  return addDays(d, w === 0 ? -6 : 1 - w)
}

export function addWorkingDays(d: ISODate, n: number) {
  let cur = d
  let left = n
  const step = n >= 0 ? 1 : -1
  while (left !== 0) {
    cur = addDays(cur, step)
    if (!isWeekend(cur)) left -= step
  }
  return cur
}

/** Every day from..to inclusive. */
export function daysBetween(from: ISODate, to: ISODate) {
  const out: ISODate[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
export const workingDaysBetween = (from: ISODate, to: ISODate) =>
  daysBetween(from, to).filter((d) => !isWeekend(d))

/** Firm horizon: days after today + 14 are tentative. */
export const FIRM_UNTIL = addDays(TODAY, 14)

const day = (d: ISODate) => new Date(toUTC(d)).getUTCDate()
const mon = (d: ISODate) => MON[new Date(toUTC(d)).getUTCMonth()]

/** "Thu, 17 Dec" */
export const fmtDay = (d: ISODate) => `${DOW[dow(d)]}, ${day(d)} ${mon(d)}`
/** "Thu 17 Dec" */
export const fmtDayNc = (d: ISODate) => `${DOW[dow(d)]} ${day(d)} ${mon(d)}`
/** "Mon 7" — column headers */
export const fmtCol = (d: ISODate) => `${DOW[dow(d)]} ${day(d)}`
/** "Tue, 8 Dec – Wed, 9 Dec" */
export const fmtRange = (a: ISODate, b: ISODate) =>
  a === b ? fmtDay(a) : `${fmtDay(a)} – ${fmtDay(b)}`

export type RangeKey =
  "today" | "thisWeek" | "nextWeek" | "twoWeeks" | "threeWeeks"

export const RANGE_LABEL: Record<RangeKey, string> = {
  today: "today",
  thisWeek: "this week",
  nextWeek: "next week",
  twoWeeks: "next 2 weeks",
  threeWeeks: "next 3 weeks",
}

export function rangeBounds(r: RangeKey): [ISODate, ISODate] {
  const mon = startOfWeek(TODAY)
  switch (r) {
    case "today":
      return [TODAY, TODAY]
    case "thisWeek":
      return [mon, addDays(mon, 6)]
    case "nextWeek":
      return [addDays(mon, 7), addDays(mon, 13)]
    case "twoWeeks":
      return [mon, addDays(mon, 13)]
    case "threeWeeks":
      return [mon, addDays(mon, 20)]
  }
}

export function timeAgo(minutes: number) {
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${Math.round(minutes)} min ago`
  return `${Math.round(minutes / 60)} h ago`
}
