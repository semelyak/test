import {
  addDays,
  addWorkingDays,
  fmtCol,
  fmtDay,
  isWeekend,
  maxDate,
  rangeBounds,
  TODAY,
  workingDaysBetween,
  type ISODate,
  type RangeKey,
} from "./dates"
import type {
  Change,
  DraftStep,
  FitResult,
  GroupBy,
  Job,
  Operation,
  Patch,
  Plan,
  ShopData,
} from "./types"

/* ───────────────────────── Lookups ───────────────────────── */

export const personName = (d: ShopData, id?: string) =>
  id ? (d.people.find((p) => p.id === id)?.name ?? id) : "Unassigned"
export const firstName = (d: ShopData, id?: string) =>
  personName(d, id).split(" ")[0]
export const wcName = (d: ShopData, id: string) =>
  d.workCentres.find((w) => w.id === id)?.name ?? id
export const jobLabel = (j: Job) => `Job ${j.id} (${j.customer})`

export const opsOfJob = (d: ShopData, jobId: string) =>
  Object.values(d.ops).filter((o) => o.jobId === jobId)

export const opStart = (o: Operation) =>
  o.bookings.length
    ? o.bookings.reduce((m, b) => (b.day < m ? b.day : m), o.bookings[0].day)
    : undefined
export const opEnd = (o: Operation) =>
  o.bookings.length
    ? o.bookings.reduce((m, b) => (b.day > m ? b.day : m), o.bookings[0].day)
    : undefined
export const isScheduled = (o: Operation) => o.bookings.length > 0

export function isLate(d: ShopData, o: Operation) {
  const end = opEnd(o)
  return !!end && o.state !== "done" && end > d.jobs[o.jobId].due
}

/** Starts before a step it waits for has ended (or that step isn't booked yet). */
export function outOfOrderBecause(
  d: ShopData,
  o: Operation
): Operation | undefined {
  const start = opStart(o)
  if (!start || o.state === "done") return undefined
  for (const pid of o.after) {
    const p = d.ops[pid]
    if (!p || p.state === "done") continue
    const pEnd = opEnd(p)
    if (!pEnd || pEnd >= start) return p
  }
  return undefined
}

const atRiskCutoff = addWorkingDays(TODAY, 5)

export function jobAtRisk(d: ShopData, j: Job) {
  const ops = opsOfJob(d, j.id).filter((o) => o.state !== "done")
  if (ops.some((o) => isLate(d, o))) return true
  return ops.some((o) => !isScheduled(o)) && j.due < atRiskCutoff
}

export function isAway(
  d: ShopData,
  personId: string | undefined,
  day: ISODate
) {
  return (
    !!personId &&
    d.absences.some((a) => a.personId === personId && a.day === day)
  )
}

/* ───────────────────────── Days in a view ───────────────────────── */

/** Working days of a range, plus weekend days only when something is booked on them. */
export function viewDays(
  d: ShopData,
  range: RangeKey,
  window?: { from: ISODate; to: ISODate }
) {
  const [from, to] = window ? [window.from, window.to] : rangeBounds(range)
  const booked = new Set(
    Object.values(d.ops).flatMap((o) => o.bookings.map((b) => b.day))
  )
  const out: ISODate[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (!isWeekend(day) || booked.has(day)) out.push(day)
  }
  return out
}

/* ───────────────────────── Load ───────────────────────── */

export type LoadCell = {
  day: ISODate
  booked: number
  capacity: number | null
  closed?: boolean
}
export type LoadRow = {
  id: string
  label: string
  capped: boolean
  cells: LoadCell[]
  idle: boolean
}

export function bookedOn(
  d: ShopData,
  day: ISODate,
  pred: (o: Operation) => boolean
) {
  let h = 0
  for (const o of Object.values(d.ops)) {
    if (!pred(o)) continue
    for (const b of o.bookings) if (b.day === day) h += b.hours
  }
  return Math.round(h * 10) / 10
}

export function loadRows(
  d: ShopData,
  groupBy: GroupBy,
  days: ISODate[]
): LoadRow[] {
  const mk = (
    id: string,
    label: string,
    capacity: number | null,
    pred: (o: Operation) => boolean,
    closedOn?: (day: ISODate) => boolean
  ): LoadRow => {
    const cells = days.map((day) => {
      const booked = bookedOn(d, day, pred)
      const closed = isWeekend(day) || (closedOn?.(day) ?? false)
      return {
        day,
        booked,
        capacity: capacity === null ? null : closed ? 0 : capacity,
        closed,
      }
    })
    return {
      id,
      label,
      capped: capacity !== null,
      cells,
      idle: cells.every((c) => c.booked === 0),
    }
  }

  if (groupBy === "workCentre") {
    return d.workCentres.map((w) =>
      mk(w.id, w.name, w.capacity, (o) => o.station === w.id)
    )
  }
  if (groupBy === "person") {
    const rows = d.people.map((p) =>
      mk(
        p.id,
        p.name,
        p.capacity,
        (o) => o.personId === p.id,
        (day) => isAway(d, p.id, day)
      )
    )
    rows.push(mk("unassigned", "Unassigned", null, (o) => !o.personId))
    return rows
  }
  return Object.values(d.jobs)
    .map((j) => mk(j.id, `Job ${j.id}`, null, (o) => o.jobId === j.id))
    .filter((r) => !r.idle)
}

/* ───────────────────────── KPIs ───────────────────────── */

export function kpis(d: ShopData, range: RangeKey) {
  const days = viewDays(d, range)
  const atRisk = Object.values(d.jobs).filter((j) => jobAtRisk(d, j)).length
  let overDays = 0
  let booked = 0
  let capacity = 0
  for (const w of d.workCentres) {
    for (const day of days) {
      const b = bookedOn(d, day, (o) => o.station === w.id)
      const cap = isWeekend(day) ? 0 : w.capacity
      booked += b
      capacity += cap
      if (b > cap) overDays++
    }
  }
  const unscheduled = Object.values(d.ops).filter(
    (o) => !isScheduled(o) && o.state !== "done"
  ).length
  const overBudget = Object.values(d.ops).filter(
    (o) => o.actual > o.budget
  ).length
  return {
    atRisk,
    overDays,
    booked: Math.round(booked),
    capacity,
    unscheduled,
    overBudget,
  }
}

/* ───────────────────────── Gantt ───────────────────────── */

export type BarState = {
  late: boolean
  ooo?: Operation
  hold: boolean
  inProgress: boolean
  pushed: boolean
  proposed: boolean
}

export type GanttBar = {
  op: Operation
  start: ISODate
  end: ISODate
  state: BarState
  label: string
}
export type GanttMarker = {
  name: string
  day: ISODate
  opId?: string
  ordered: boolean
  late: boolean
}
export type GanttRow = {
  id: string
  label: string
  sub?: string
  bars: GanttBar[]
  markers: GanttMarker[]
  due?: ISODate
  rank: number
}

export function ganttRows(
  d: ShopData,
  groupBy: GroupBy,
  days: ISODate[],
  opts: { jobIds?: string[]; proposedOps?: Set<string> } = {}
): GanttRow[] {
  const from = days[0]
  const to = days[days.length - 1]
  const inRange = (o: Operation) => {
    const s = opStart(o)
    const e = opEnd(o)
    return !!s && !!e && s <= to && e >= from && o.state !== "done"
  }
  const overCap = new Set<string>()
  for (const w of d.workCentres)
    for (const day of days) {
      if (
        bookedOn(d, day, (o) => o.station === w.id) >
        (isWeekend(day) ? 0 : w.capacity)
      )
        overCap.add(`${w.id}|${day}`)
    }

  const bar = (o: Operation): GanttBar => {
    const state: BarState = {
      late: isLate(d, o),
      ooo: outOfOrderBecause(d, o),
      hold: o.state === "on_hold",
      inProgress: o.state === "in_progress",
      pushed:
        !!opts.proposedOps?.has(o.id) &&
        o.bookings.some((b) => overCap.has(`${o.station}|${b.day}`)),
      proposed: false,
    }
    return {
      op: o,
      start: opStart(o)!,
      end: opEnd(o)!,
      state,
      label: state.hold ? (o.holdReason ?? "On hold") : o.name,
    }
  }
  const rankOf = (bars: GanttBar[], due?: ISODate) => {
    const dueKey = due ? Number(due.replace(/-/g, "")) / 1e8 : 1
    if (bars.some((b) => b.state.proposed)) return 0 + dueKey
    if (bars.some((b) => b.state.late || b.state.ooo || b.state.pushed))
      return 1 + dueKey
    if (bars.some((b) => b.state.inProgress)) return 2 + dueKey
    return 3 + dueKey
  }
  const byStart = (a: GanttBar, b: GanttBar) =>
    a.start < b.start ? -1 : a.start > b.start ? 1 : 0

  let rows: GanttRow[] = []
  if (groupBy === "job") {
    const jobs = opts.jobIds
      ? opts.jobIds.map((id) => d.jobs[id]).filter(Boolean)
      : Object.values(d.jobs)
    for (const j of jobs) {
      const bars = opsOfJob(d, j.id).filter(inRange).map(bar).sort(byStart)
      if (!bars.length) continue
      const markers: GanttMarker[] = d.materials
        .filter((m) => m.jobId === j.id && m.state !== "received")
        .map((m) => {
          const day = m.eta ?? addDays(addDays(TODAY, 14), 1)
          const op = m.opId ? d.ops[m.opId] : undefined
          const end = op ? opEnd(op) : undefined
          return {
            name: m.name,
            day,
            opId: m.opId,
            ordered: m.state === "ordered",
            late: !!end && day > j.due,
          }
        })
      rows.push({
        id: j.id,
        label: `Job ${j.id} (${j.customer})`,
        bars,
        markers,
        due: j.due,
        rank: opts.jobIds
          ? opts.jobIds.indexOf(j.id)
          : rankOf(bars, j.due) + (j.seq ?? 0) * 1e-11,
      })
    }
  } else if (groupBy === "workCentre") {
    for (const w of d.workCentres) {
      const bars = Object.values(d.ops)
        .filter((o) => o.station === w.id && inRange(o))
        .map(bar)
        .sort(byStart)
      rows.push({
        id: w.id,
        label: w.name,
        sub: `${w.capacity} h/day`,
        bars,
        markers: [],
        rank: 0,
      })
    }
  } else {
    for (const p of [
      ...d.people,
      { id: "", name: "Unassigned", capacity: 0, stations: [] },
    ]) {
      const bars = Object.values(d.ops)
        .filter((o) => (o.personId ?? "") === p.id && inRange(o))
        .map(bar)
        .sort(byStart)
      rows.push({
        id: p.id || "unassigned",
        label: p.name,
        bars,
        markers: [],
        rank: 0,
      })
    }
    rows = rows.filter((r) => r.bars.length)
  }
  if (groupBy === "job") rows.sort((a, b) => a.rank - b.rank)
  return rows
}

/* ───────────────────────── Changes & undo ───────────────────────── */

export function applyChanges(
  data: ShopData,
  changes: Change[]
): { data: ShopData; patch: Patch } {
  const next: ShopData = {
    ...data,
    ops: { ...data.ops },
    jobs: { ...data.jobs },
    absences: [...data.absences],
  }
  const patch: Patch = { ops: {}, jobs: {} }
  const touchOp = (id: string) => {
    if (!(id in patch.ops)) patch.ops[id] = data.ops[id] ?? null
  }
  const touchJob = (id: string) => {
    if (!(id in patch.jobs)) patch.jobs[id] = data.jobs[id] ?? null
  }
  for (const c of changes) {
    switch (c.kind) {
      case "absence":
        patch.absences ??= data.absences
        next.absences.push(
          ...c.days.map((day) => ({ personId: c.personId, day }))
        )
        break
      case "reassign":
        touchOp(c.opId)
        next.ops[c.opId] = { ...next.ops[c.opId], personId: c.to }
        break
      case "move": {
        touchOp(c.opId)
        const o = next.ops[c.opId]
        const n = Math.max(1, c.days ?? 1)
        const days = [c.to]
        while (days.length < n)
          days.push(addWorkingDays(days[days.length - 1], 1))
        const each = Math.round((o.hours / n) * 10) / 10
        next.ops[c.opId] = {
          ...o,
          bookings: days.map((day, i) => ({
            day,
            hours:
              i === n - 1
                ? Math.round((o.hours - each * (n - 1)) * 10) / 10
                : each,
          })),
        }
        break
      }
      case "hold":
        touchOp(c.opId)
        next.ops[c.opId] = {
          ...next.ops[c.opId],
          state: "on_hold",
          holdReason: c.reason,
        }
        break
      case "priority":
        touchJob(c.jobId)
        next.jobs[c.jobId] = { ...next.jobs[c.jobId], priority: c.priority }
        break
      case "createJob":
        touchJob(c.job.id)
        next.jobs[c.job.id] = c.job
        for (const o of c.ops) {
          touchOp(o.id)
          next.ops[o.id] = o
        }
        break
    }
  }
  return { data: next, patch }
}

export function restore(data: ShopData, patch: Patch): ShopData {
  const next: ShopData = {
    ...data,
    ops: { ...data.ops },
    jobs: { ...data.jobs },
  }
  for (const [id, o] of Object.entries(patch.ops)) {
    if (o) next.ops[id] = o
    else delete next.ops[id]
  }
  for (const [id, j] of Object.entries(patch.jobs)) {
    if (j) next.jobs[id] = j
    else delete next.jobs[id]
  }
  if (patch.absences) next.absences = patch.absences
  return next
}

/** A patch is out of date when a record it would restore changed since. */
export function changedOps(changes: Change[]) {
  return changes.flatMap((c) =>
    "opId" in c
      ? [c.opId]
      : c.kind === "createJob"
        ? c.ops.map((o) => o.id)
        : []
  )
}

/* ───────────────────────── Plans ───────────────────────── */

let planSeq = 0
export const newId = (p: string) =>
  `${p}-${Date.now().toString(36)}-${(planSeq++).toString(36)}`

function freeHours(d: ShopData, personId: string, day: ISODate) {
  const p = d.people.find((x) => x.id === personId)!
  if (isAway(d, personId, day) || isWeekend(day)) return 0
  return p.capacity - bookedOn(d, day, (o) => o.personId === personId)
}

/** "Lee is off sick tomorrow and Thursday": cover each of their steps with a qualified person. */
export function coverPlan(
  d: ShopData,
  personId: string,
  days: ISODate[]
): Plan {
  const name = personName(d, personId)
  const dayList = days.map(fmtDay).join(", ")
  const changes: Change[] = [{ kind: "absence", personId, days }]
  const lines = [`${name} away ${dayList}`]
  let work = applyChanges(d, changes).data
  const theirs = Object.values(d.ops)
    .filter(
      (o) =>
        o.personId === personId && o.bookings.some((b) => days.includes(b.day))
    )
    .sort((a, b) => (opStart(a)! < opStart(b)! ? -1 : 1))
  let covered = 0
  for (const o of theirs) {
    const day = opStart(o)!
    const options = d.people
      .filter((p) => p.id !== personId && p.stations.includes(o.station))
      .map((p) => ({ p, free: freeHours(work, p.id, day) }))
      .filter((x) => x.free >= o.hours)
      .sort((a, b) => b.free - a.free)
    const pick = options[0]
    if (!pick) continue
    const ch: Change = { kind: "reassign", opId: o.id, to: pick.p.id }
    changes.push(ch)
    work = applyChanges(work, [ch]).data
    covered++
    lines.push(`${o.name} (Job ${o.jobId}): ${name} → ${pick.p.name}`)
  }
  const title = `${name} away ${dayList}: cover ${covered} operation(s)`
  return {
    id: newId("plan"),
    title,
    lines,
    changes,
    effect: `${changes.length} change(s) · no job slips`,
    status: "pending",
  }
}

export function planWindow(
  d: ShopData,
  plan: Plan
): { from: ISODate; to: ISODate } {
  const daysTouched = changedOps(plan.changes)
    .flatMap((id) => d.ops[id]?.bookings.map((b) => b.day) ?? [])
    .sort()
  if (!daysTouched.length) return { from: TODAY, to: TODAY }
  return { from: daysTouched[0], to: daysTouched[daysTouched.length - 1] }
}

/* ───────────────────────── Scheduler (very small) ───────────────────────── */

export function placeSteps(
  d: ShopData,
  steps: DraftStep[],
  name: string,
  due: ISODate
): FitResult {
  const hours = steps.reduce((s, x) => s + (Number(x.hours) || 0), 0)
  const placements: FitResult["placements"] = []
  const ends: Record<string, ISODate> = {}
  const booked: Record<string, number> = {}
  const key = (a: string, day: ISODate) => `${a}|${day}`
  const earliest = addWorkingDays(TODAY, 1)
  let finish = earliest
  let first: ISODate | undefined
  for (const s of steps) {
    let left = Number(s.hours) || 0
    const wc = d.workCentres.find((w) => w.id === s.station)
    if (!wc || left <= 0) continue
    let day = s.after.reduce(
      (m, a) => (ends[a] ? maxDate(m, ends[a]) : m),
      earliest
    )
    let guard = 0
    while (left > 0.05 && guard++ < 60) {
      if (!isWeekend(day)) {
        const stFree =
          wc.capacity -
          bookedOn(d, day, (o) => o.station === wc.id) -
          (booked[key(wc.id, day)] ?? 0)
        const candidates = d.people
          .filter((p) =>
            s.personId ? p.id === s.personId : p.stations.includes(wc.id)
          )
          .map((p) => ({
            p,
            free: freeHours(d, p.id, day) - (booked[key(p.id, day)] ?? 0),
          }))
          .sort((a, b) => b.free - a.free)
        const who = candidates[0]
        const take = Math.min(left, stFree, who ? who.free : 0)
        if (take >= 1 || (take > 0 && take >= left)) {
          const h = Math.round(take * 10) / 10
          placements.push({
            station: wc.id,
            personId: who?.p.id,
            day,
            hours: h,
          })
          booked[key(wc.id, day)] = (booked[key(wc.id, day)] ?? 0) + h
          if (who)
            booked[key(who.p.id, day)] = (booked[key(who.p.id, day)] ?? 0) + h
          left -= h
          first ??= day
          s.placed = {
            from: s.placed?.from && s.placed.from < day ? s.placed.from : day,
            to: day,
            personId: who?.p.id,
          }
          if (left <= 0.05) break
        }
      }
      day = addDays(day, 1)
    }
    ends[s.id] = day
    finish = maxDate(finish, day)
  }
  const feasible = finish <= due
  const spare = feasible
    ? workingDaysBetween(addDays(finish, 1), due).length
    : 0
  return {
    feasible,
    name,
    hours,
    due,
    start: first,
    finish,
    spare,
    reason: feasible ? undefined : `The earliest finish is ${fmtDay(finish)}.`,
    basis: `${steps.length} step(s) as given`,
    placements,
  }
}

export { fmtCol }
