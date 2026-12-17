/**
 * Previews for direct manipulation on the Gantt (brief §8): a drop never writes
 * anything; it produces a preview — what moves, why, the finish line and side
 * effects — whose Apply is the confirmation.
 */
import {
  addDays,
  addWorkingDays,
  fmtDay,
  fmtDayNc,
  isWeekend,
  TODAY,
  workingDaysBetween,
  type ISODate,
} from "./dates"
import {
  applyChanges,
  bookedOn,
  firstName,
  isAway,
  opEnd,
  opsOfJob,
  opStart,
  personName,
  wcName,
} from "./shop"
import type { Change, Operation, ShopData } from "./types"

export type Tone = "ok" | "warn" | "bad" | "muted"
export type Line = { text: string; tone?: Tone }

export type MovePreview = {
  title: string
  moves: Line[]
  why: Line[]
  finish?: Line
  effects: Line[]
  changes: Change[]
  /** Set when the drop cannot be applied; the preview then offers only Cancel. */
  refused?: string
}

const nextWorkday = (d: ISODate) => addWorkingDays(d, 1)

/** Where an operation can actually start on or after `from`, and why it moved. */
function place(
  work: ShopData,
  op: Operation,
  from: ISODate,
  personId: string | undefined,
  why: Line[]
): ISODate {
  // Staying on its current day doesn't change the station's load.
  const current = opStart(op)
  let day = from
  if (isWeekend(day)) {
    day = nextWorkday(day)
    why.push({ text: `${fmtDay(from)} isn't a working day, so it goes to ${fmtDay(day)}`, tone: "muted" })
  }
  // It can't start before what it waits for has ended.
  const preds = op.after
    .map((id) => work.ops[id])
    .filter((p): p is Operation => !!p && p.state !== "done" && !!opEnd(p))
  const latest = preds.reduce<Operation | undefined>(
    (m, p) => (!m || opEnd(p)! > opEnd(m)! ? p : m),
    undefined
  )
  if (latest && opEnd(latest)! >= day) {
    day = nextWorkday(opEnd(latest)!)
    why.push({
      text: `${op.name} can't start before ${latest.name} ends, so it starts ${fmtDay(day)}`,
    })
  }
  // Find a day with room on the station and for the person.
  const wc = work.workCentres.find((w) => w.id === op.station)
  for (let guard = 0; guard < 40; guard++) {
    if (personId && isAway(work, personId, day)) {
      const next = nextWorkday(day)
      why.push({ text: `${firstName(work, personId)} is away on ${fmtDay(day)}, so ${op.name} starts ${fmtDay(next)}` })
      day = next
      continue
    }
    const stationFree =
      wc && day !== current
        ? wc.capacity - bookedOn(work, day, (o) => o.station === wc.id && o.id !== op.id)
        : Infinity
    if (stationFree + 1e-6 < op.hours) {
      const next = nextWorkday(day)
      why.push({ text: `${wc?.name ?? op.station} is full on ${fmtDay(day)}, so it starts ${fmtDay(next)}` })
      day = next
      continue
    }
    if (personId) {
      const cap = work.people.find((p) => p.id === personId)?.capacity ?? 8
      const free = cap - bookedOn(work, day, (o) => o.personId === personId && o.id !== op.id)
      if (free + 1e-6 < op.hours) {
        const next = nextWorkday(day)
        why.push({ text: `${firstName(work, personId)} is fully booked on ${fmtDay(day)}, so it starts ${fmtDay(next)}` })
        day = next
        continue
      }
    }
    break
  }
  return day
}

/** Push later steps of the same job that would now start too early. */
function cascade(work: ShopData, moved: Operation, changes: Change[], moves: Line[], why: Line[]) {
  let current = work
  const queue = [moved.id]
  const seen = new Set(queue)
  while (queue.length) {
    const id = queue.shift()!
    const end = opEnd(current.ops[id])
    for (const s of opsOfJob(current, moved.jobId)) {
      if (!s.after.includes(id) || seen.has(s.id) || s.state === "done" || !opStart(s)) continue
      seen.add(s.id)
      if (end && opStart(s)! <= end) {
        const from = opStart(s)!
        const day = place(current, s, nextWorkday(end), s.personId, why)
        const ch: Change = { kind: "move", opId: s.id, to: day }
        changes.push(ch)
        current = applyChanges(current, [ch]).data
        moves.push({ text: `${s.name}: ${fmtDayNc(from)} → ${fmtDayNc(day)}` })
        queue.push(s.id)
      } else if (end) {
        moves.push({ text: `${s.name} stays ${fmtDay(opStart(s)!)}`, tone: "muted" })
      }
    }
  }
  return current
}

function finishLine(before: ShopData, after: ShopData, jobId: string): { finish?: Line; effects: Line[] } {
  const job = after.jobs[jobId]
  const end = (d: ShopData) =>
    opsOfJob(d, jobId)
      .filter((o) => o.state !== "done" && opEnd(o))
      .map((o) => opEnd(o)!)
      .sort()
      .pop()
  const was = end(before)
  const now = end(after)
  const effects: Line[] = []
  if (!now) return { effects }
  let finish: Line
  if (now <= job.due) {
    finish = { text: `Finishes ${fmtDay(now)}, due ${fmtDay(job.due)} ✓ on time`, tone: "ok" }
  } else {
    const late = workingDaysBetween(addDays(job.due, 1), now).length
    finish = {
      text: `Finishes ${fmtDay(now)}, due ${fmtDay(job.due)} · ⚠ ${late} working day${late === 1 ? "" : "s"} late`,
      tone: "bad",
    }
  }
  if (was && now > was) {
    effects.push({ text: `Slips job ${jobId} to ${fmtDay(now)}`, tone: now > job.due ? "bad" : "warn" })
  }
  return { finish, effects }
}

/** New station overloads the change creates. */
function capacityEffects(before: ShopData, after: ShopData, changes: Change[]): Line[] {
  const days = new Set<ISODate>()
  for (const c of changes) if ("opId" in c) after.ops[c.opId]?.bookings.forEach((b) => days.add(b.day))
  const out: Line[] = []
  for (const day of [...days].sort()) {
    for (const w of after.workCentres) {
      const cap = isWeekend(day) ? 0 : w.capacity
      const a = bookedOn(after, day, (o) => o.station === w.id)
      const b = bookedOn(before, day, (o) => o.station === w.id)
      if (a > cap && a > b) {
        out.push({
          text: `Pushes ${w.name} past capacity on ${fmtDay(day)} (+${Math.round((a - Math.max(b, cap)) * 10) / 10} h)`,
          tone: "warn",
        })
      }
    }
  }
  return out
}

/** Drag one bar to a day (and, in the person view, to a person). `toPerson`: undefined = keep, null = unassign. */
export function previewMove(
  data: ShopData,
  opId: string,
  toDay: ISODate,
  toPerson?: string | null
): MovePreview {
  const op = data.ops[opId]
  const from = opStart(op)!
  const changes: Change[] = []
  const moves: Line[] = []
  const why: Line[] = []
  const title = (day: ISODate) =>
    toPerson !== undefined && toPerson !== (op.personId ?? null)
      ? `Give ${op.name} (Job ${op.jobId}) to ${toPerson ? personName(data, toPerson) : "nobody"} on ${fmtDay(day)}`
      : `Move ${op.name} (Job ${op.jobId}) to ${fmtDay(day)}`

  if (toDay < TODAY) {
    return { title: title(toDay), moves, why, effects: [], changes, refused: `${fmtDay(toDay)} is before today` }
  }
  const samePerson = toPerson === undefined || toPerson === (op.personId ?? null)
  if (toDay === from && samePerson) {
    return { title: title(toDay), moves, why, effects: [], changes, refused: "Nothing changes: it already starts there" }
  }
  let person = op.personId
  if (toPerson !== undefined && toPerson !== (op.personId ?? null)) {
    if (toPerson) {
      const p = data.people.find((x) => x.id === toPerson)
      if (!p?.stations.includes(op.station)) {
        return {
          title: title(toDay),
          moves,
          why,
          effects: [],
          changes,
          refused: `${personName(data, toPerson)} isn't qualified for ${wcName(data, op.station)}`,
        }
      }
    }
    person = toPerson ?? undefined
    changes.push({ kind: "reassign", opId, to: person })
    moves.push({ text: `${op.name}: ${personName(data, op.personId)} → ${personName(data, person)}` })
  }

  let work = applyChanges(data, changes).data
  const day = place(work, work.ops[opId], toDay, person, why)
  if (day === from && !changes.length) {
    return { title: title(day), moves, why: [], effects: [], changes, refused: "Nothing changes: it already starts there" }
  }
  if (day !== from) {
    const ch: Change = { kind: "move", opId, to: day }
    changes.push(ch)
    work = applyChanges(work, [ch]).data
    moves.unshift({ text: `${op.name}: ${fmtDayNc(from)} → ${fmtDayNc(day)}` })
  }
  if (day !== from) work = cascade(work, work.ops[opId], changes, moves, why)
  const { finish, effects } = finishLine(data, work, op.jobId)
  return {
    title: title(day),
    moves,
    why,
    finish,
    effects: [...effects, ...capacityEffects(data, work, changes)],
    changes,
  }
}

/** Drag a whole job by its grip: every booked step moves by `delta` working days, in order. */
export function previewJobShift(data: ShopData, jobId: string, delta: number): MovePreview {
  const ops = opsOfJob(data, jobId)
    .filter((o) => o.state !== "done" && opStart(o))
    .sort((a, b) => (opStart(a)! < opStart(b)! ? -1 : 1))
  const first = opStart(ops[0])!
  const target = addWorkingDays(first, delta)
  const base = { moves: [] as Line[], why: [] as Line[], effects: [] as Line[], changes: [] as Change[] }
  if (!delta) {
    return { title: `Move job ${jobId}`, ...base, refused: "Nothing changes: it already starts there" }
  }
  if (target < TODAY) {
    return { title: `Move job ${jobId} to start ${fmtDay(target)}`, ...base, refused: `${fmtDay(target)} is before today` }
  }
  let work = data
  for (const o of ops) {
    const from = opStart(o)!
    const day = place(work, work.ops[o.id], addWorkingDays(from, delta), o.personId, base.why)
    const ch: Change = { kind: "move", opId: o.id, to: day }
    base.changes.push(ch)
    work = applyChanges(work, [ch]).data
    base.moves.push({ text: `${o.name}: ${fmtDayNc(from)} → ${fmtDayNc(day)}` })
  }
  const lands = opsOfJob(work, jobId)
    .filter((o) => o.state !== "done" && opStart(o))
    .map((o) => opStart(o)!)
    .sort()[0]
  const { finish, effects } = finishLine(data, work, jobId)
  return {
    title: `Move job ${jobId} to start ${fmtDay(lands)}`,
    ...base,
    finish,
    effects: [...effects, ...capacityEffects(data, work, base.changes)],
  }
}
