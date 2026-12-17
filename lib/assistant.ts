/**
 * A scripted stand-in for the AI assistant (Phase 1 has no model behind it).
 * It recognises the example questions from the brief and answers in the
 * brief's format: one short sentence plus widgets and actions.
 */
import {
  addDays,
  addWorkingDays,
  dow,
  fmtDay,
  isWeekend,
  maxDate,
  startOfWeek,
  TODAY,
  type ISODate,
} from "./dates"
import { customers } from "./seed"
import {
  coverPlan,
  firstName,
  jobAtRisk,
  newId,
  opEnd,
  opsOfJob,
  opStart,
  personName,
  placeSteps,
  planWindow,
  wcName,
} from "./shop"
import type {
  ChatActionDef,
  DraftStep,
  JobDraft,
  Part,
  Plan,
  ShopCard,
  ShopData,
  WidgetSpec,
} from "./types"

export type Reply = {
  parts: Part[]
  plans?: Plan[]
  forms?: JobDraft[]
  title?: string
  addTile?: WidgetSpec
  activeFormId?: string | null
}

export type AssistantContext = {
  data: ShopData
  cards: ShopCard[]
  forms: Record<string, JobDraft>
  activeFormId?: string
}

const text = (t: string): Part => ({ kind: "text", text: t })
const action = (a: Omit<ChatActionDef, "id">): ChatActionDef => ({
  id: newId("act"),
  ...a,
})

/* ───────────────────────── Parsing helpers ───────────────────────── */

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
]
const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
]

export function parseDate(raw: string): ISODate | undefined {
  const s = raw.toLowerCase().trim()
  if (/\btoday\b/.test(s)) return TODAY
  if (/\btomorrow\b/.test(s)) return addWorkingDays(TODAY, 1)
  if (/end of next week/.test(s)) return addDays(startOfWeek(TODAY), 11)
  if (/end of (the |this )?week/.test(s)) return addDays(startOfWeek(TODAY), 4)
  if (/in 2 weeks|in two weeks/.test(s)) return addDays(TODAY, 14)
  const dm = s.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/
  )
  const md = s.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})(?:st|nd|rd|th)?\b/
  )
  const m = dm
    ? { d: +dm[1], m: dm[2] }
    : md
      ? { d: +md[2], m: md[1] }
      : undefined
  if (m) {
    const mi = MONTHS.indexOf(m.m)
    const year = mi < 6 ? 2027 : 2026
    return `${year}-${String(mi + 1).padStart(2, "0")}-${String(m.d).padStart(2, "0")}`
  }
  const th = s.match(/\bthe (\d{1,2})(?:st|nd|rd|th)\b/)
  if (th) return `2026-12-${String(+th[1]).padStart(2, "0")}`
  const wd = WEEKDAYS.findIndex((w) => s.includes(w))
  if (wd >= 0) {
    let d = addDays(TODAY, 1)
    while (dow(d) !== wd) d = addDays(d, 1)
    return d
  }
  return undefined
}

function matchStation(data: ShopData, s: string) {
  const l = s.toLowerCase()
  return data.workCentres.find(
    (w) =>
      l.includes(w.name.toLowerCase()) ||
      l.includes(w.name.split(" ")[0].toLowerCase())
  )
}

function matchPerson(data: ShopData, s: string) {
  const l = s.toLowerCase()
  return data.people.find((p) => l.includes(p.name.split(" ")[0].toLowerCase()))
}

/** Fill a job draft from a typed message ("Test customer, 12 dec, laser cut, 4 h"). */
export function fillDraft(
  data: ShopData,
  draft: JobDraft,
  message: string
): JobDraft {
  const next: JobDraft = {
    ...draft,
    steps: draft.steps.map((s) => ({ ...s })),
    source: "message",
  }
  const tokens = message
    .split(/,|;|\bthen\b|\band\b/i)
    .map((t) => t.trim())
    .filter(Boolean)
  let pending: DraftStep | undefined
  for (const tok of tokens) {
    const hours = tok.match(/(\d+(?:\.\d+)?)\s*(h|hrs?|hours?)\b/i)
    const station = matchStation(data, tok)
    const date = parseDate(tok)
    const cust = customers.find(
      (c) =>
        c.toLowerCase().startsWith(tok.toLowerCase().split(" ")[0]) &&
        tok.length > 3
    )
    if (station || hours) {
      if (station && hours) {
        next.steps.push(step(station.id, +hours[1], tok, next.steps))
      } else if (station) {
        pending = step(station.id, "", tok, next.steps)
        next.steps.push(pending)
      } else if (hours) {
        const target = pending ?? next.steps.findLast((s) => s.hours === "")
        if (target) {
          target.hours = +hours[1]
          target.read = `Read: "${target.read}" → ${wcName(data, target.station)} · "${tok}" → ${+hours[1]}`
          pending = undefined
        }
      }
      continue
    }
    if (
      /\bby\b|\bdue\b|before/i.test(tok) ||
      (date && !/[a-z]{4,}\s+[a-z]{4,}/i.test(tok))
    ) {
      if (date) {
        next.due = date
        continue
      }
    }
    if (cust && !next.customer) {
      next.customer = cust
      continue
    }
    if (!next.name)
      next.name = cap(tok.replace(/^(new job|job)( for)?/i, "").trim() || tok)
    else if (!next.customer) next.customer = cap(tok.replace(/^for\s+/i, ""))
  }
  for (const s of next.steps)
    if (s.read && !s.read.startsWith("Read:"))
      s.read = `Read: "${s.read}" → ${wcName(data, s.station)} ${s.hours} h`
  return next
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function step(
  station: string,
  hours: number | "",
  read: string,
  existing: DraftStep[]
): DraftStep {
  const prev = existing[existing.length - 1]
  return {
    id: newId("step"),
    station,
    hours,
    after: prev ? [prev.id] : [],
    read,
  }
}

export function missingFields(d: JobDraft) {
  const out: string[] = []
  if (!d.name) out.push("name")
  if (!d.customer) out.push("customer")
  if (!d.due) out.push("due date")
  if (!d.steps.length || d.steps.some((s) => !s.hours)) out.push("steps")
  return out
}

export function newDraft(): JobDraft {
  return {
    id: newId("form"),
    name: "",
    customer: "",
    due: "",
    priority: "medium",
    notes: "",
    steps: [],
    status: "open",
  }
}

function draftQuestion(d: JobDraft) {
  const miss = missingFields(d)
  if (miss.length === 4)
    return "What's the job name, customer, due date, and steps or total hours?"
  if (!miss.length)
    return "The draft has all the details. Review the form to check capacity and create the job."
  const words = miss.map((m) => (m === "steps" ? "steps or total hours" : m))
  const list =
    words.length > 1
      ? `${words.slice(0, -1).join(", ")}, and ${words[words.length - 1]}`
      : words[0]
  return `What ${list} should I use for the ${d.name.toLowerCase() || "job"}?`
}

/* ───────────────────────── Intent handlers ───────────────────────── */

function absenceDays(s: string): ISODate[] {
  const l = s.toLowerCase()
  const start = addWorkingDays(TODAY, 1)
  if (/end of (the |this )?week|rest of the week/.test(l)) {
    const fri = addDays(startOfWeek(TODAY), 4)
    const out: ISODate[] = []
    for (let d = start; d <= fri; d = addDays(d, 1))
      if (!isWeekend(d)) out.push(d)
    return out
  }
  const out = new Set<ISODate>()
  if (/\btoday\b/.test(l)) out.add(TODAY)
  if (/\btomorrow\b/.test(l)) out.add(start)
  WEEKDAYS.forEach((w, i) => {
    if (l.includes(w)) {
      let d = addDays(TODAY, 1)
      while (dow(d) !== i) d = addDays(d, 1)
      out.add(d)
    }
  })
  return out.size ? [...out].sort() : [start]
}

function closeJobs(data: ShopData, id: string) {
  return Object.keys(data.jobs)
    .map((k) => ({ k, score: [...id].filter((c, i) => k[i] === c).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => `Job ${x.k}`)
}

function jobAnswer(data: ShopData, id: string): Reply {
  const job = data.jobs[id]
  if (!job)
    return {
      parts: [
        text(
          `There's no Job ${id}. Did you mean ${closeJobs(data, id).join(", ")}?`
        ),
      ],
    }
  const ops = opsOfJob(data, id)
  const booked = ops.filter((o) => o.bookings.length)
  const unscheduled = ops.length - booked.length
  const last = booked
    .map((o) => opEnd(o)!)
    .sort()
    .pop()
  const first = booked.map((o) => opStart(o)!).sort()[0]
  const risk = jobAtRisk(data, job)
  const sentence = last
    ? `Job ${id} for ${job.customer} is due ${fmtDay(job.due)} and finishes ${fmtDay(last)}${risk ? ", so it will miss its date" : ""}${unscheduled ? `; ${unscheduled} step(s) aren't scheduled yet` : ""}.`
    : `Job ${id} for ${job.customer} is due ${fmtDay(job.due)}; none of its ${ops.length} steps are scheduled yet.`
  const parts: Part[] = [text(sentence)]
  if (first) {
    parts.push({
      kind: "widget",
      spec: {
        type: "gantt",
        groupBy: "job",
        range: "twoWeeks",
        jobIds: [id],
        window: {
          from: first < TODAY ? first : TODAY,
          to: maxDate(last!, job.due),
        },
        title: `Job ${id} (${job.customer}) on the plan`,
      },
    })
  }
  return { parts }
}

const BARE_SPLIT: [string, number][] = [
  ["laser", 0.2],
  ["brake", 0.2],
  ["mig", 0.3],
  ["powder", 0.1],
  ["assembly", 0.2],
]

export function respond(ctx: AssistantContext, raw: string): Reply {
  const { data } = ctx
  const s = raw.trim()
  const l = s.toLowerCase()

  /* Ongoing job draft: the next message fills it */
  const draft = ctx.activeFormId ? ctx.forms[ctx.activeFormId] : undefined
  if (
    draft &&
    draft.status === "open" &&
    !/\?$/.test(s) &&
    !/^(show|tell|what|who|gantt)/i.test(s)
  ) {
    const filled = fillDraft(data, draft, s)
    const done = missingFields(filled).length === 0
    return {
      parts: done
        ? [text(draftQuestion(filled)), { kind: "jobForm", formId: filled.id }]
        : [text(draftQuestion(filled))],
      forms: [filled],
      activeFormId: filled.id,
    }
  }

  /* New job */
  if (/\b(add a |create a )?new job\b|add a job/.test(l)) {
    const d = fillDraft(
      data,
      newDraft(),
      s.replace(/^(add a |create a )?new job:?/i, "")
    )
    const done = missingFields(d).length === 0
    return {
      parts: done
        ? [text(draftQuestion(d)), { kind: "jobForm", formId: d.id }]
        : [text(draftQuestion(d))],
      forms: [d],
      activeFormId: d.id,
      title: "Add a new job",
    }
  }

  /* Someone is away */
  const who = matchPerson(data, s)
  if (who && /\b(sick|away|off|leave|out)\b/.test(l)) {
    const days = absenceDays(l).filter((d) => !isWeekend(d))
    const plan = coverPlan(data, who.id, days)
    const n = plan.changes.length - 1
    const win = planWindow(data, plan)
    const jobs = [
      ...new Set(
        plan.changes.flatMap((c) =>
          c.kind === "reassign" ? [data.ops[c.opId].jobId] : []
        )
      ),
    ]
    const stations = [
      ...new Set(
        plan.changes.flatMap((c) =>
          c.kind === "reassign" ? [data.ops[c.opId].station] : []
        )
      ),
    ]
    const parts: Part[] = [
      text(
        n
          ? `I've prepared a cover plan for ${who.name.split(" ")[0]}'s absence, reassigning ${n === 4 ? "four" : n} operation${n === 1 ? "" : "s"}; it's feasible with no job slips. The changes are proposed, not applied.`
          : `${who.name.split(" ")[0]} has nothing booked on those days, so I've only recorded the absence. It's proposed, not applied.`
      ),
      { kind: "plan", planId: plan.id },
    ]
    if (n) {
      parts.push(
        {
          kind: "widget",
          overlayPlanId: plan.id,
          spec: {
            type: "gantt",
            groupBy: "job",
            range: "twoWeeks",
            jobIds: jobs,
            window: win,
            title: "On the plan with this change",
          },
        },
        {
          kind: "widget",
          overlayPlanId: plan.id,
          spec: {
            type: "load",
            groupBy: "workCentre",
            range: "thisWeek",
            show: "free",
            showIdle: true,
            window: win,
            rowIds: stations,
            title: "Load with this change",
          },
        }
      )
    }
    parts.push({
      kind: "actions",
      actions: [
        action({
          label: "Apply",
          primary: true,
          effect: `${plan.title}: ${plan.effect}`,
          run: { kind: "applyPlan", planId: plan.id },
        }),
        action({
          label: "Cancel",
          effect: "Nothing changes",
          run: { kind: "cancelPlan", planId: plan.id },
        }),
      ],
    })
    return {
      parts,
      plans: [plan],
      title:
        `${who.name.split(" ")[0]} ${/sick/.test(l) ? "Sick" : "Away"} ${/end of (the )?week/.test(l) ? "Until End of Week" : ""}`.trim(),
    }
  }

  /* Fit check: "Can we fit the Hale kitchen, 40 hours, before 12 Dec?" */
  const fit = l.match(
    /fit (?:the )?(.*?),?\s*(\d+(?:\.\d+)?)\s*(?:h|hours?)\b.*?before (.+?)\??$/
  )
  if (fit) {
    const name = cap(fit[1].trim() || "New job").replace(/,$/, "")
    const total = +fit[2]
    const due = parseDate(fit[3]) ?? addDays(TODAY, 10)
    const d = newDraft()
    d.name = name
    d.due = due
    d.source = "closest"
    let prev: string | undefined
    for (const [station, share] of BARE_SPLIT) {
      const id = newId("step")
      d.steps.push({
        id,
        station,
        hours: Math.round(total * share * 10) / 10,
        after: prev ? [prev] : [],
      })
      prev = id
    }
    const result = placeSteps(
      data,
      d.steps.map((x) => ({ ...x })),
      name,
      due
    )
    result.basis = "Proposed steps · Split like Job 81138: the closest past job"
    const verdict = result.feasible
      ? `Yes. ${name} (${total} h, split like Job 81138) fits if it starts ${fmtDay(result.start!)}: it finishes ${fmtDay(result.finish!)}, ${result.spare} working day(s) before ${fmtDay(due)}.`
      : `No: ${name} (${total} h) can't finish before ${fmtDay(due)}. ${result.reason}`
    return {
      parts: [
        text(verdict),
        { kind: "fit", fit: result },
        {
          kind: "actions",
          actions: [
            action({
              label: `Create ${name} from these steps`,
              primary: true,
              effect: "Opens the job form; nothing is written yet",
              run: { kind: "openForm", formId: d.id },
            }),
          ],
        },
      ],
      forms: [d],
      title: `Fit ${name}`,
    }
  }

  /* Tell me about / show job N */
  const jobQ =
    s.match(/(?:tell me about|show|about)\s+job\s+([\w ]+?)\??$/i) ??
    s.match(/^job\s+(\d+)/i)
  if (jobQ) return jobAnswer(data, jobQ[1].trim())

  /* What needs me */
  if (/needs? (me|attention)|what needs/.test(l)) {
    const open = ctx.cards.filter((c) => !c.handled)
    const crit = open.filter((c) => c.severity === "critical").length
    return {
      parts: [
        text(
          `${open.length} card${open.length === 1 ? "" : "s"} need you, ${crit} of them critical.`
        ),
        { kind: "widget", spec: { type: "attention", severity: "all" } },
      ],
    }
  }

  /* Who's working */
  if (/who'?s working|who is working|what is \w+ doing/.test(l)) {
    const p = matchPerson(data, s)
    if (p && /doing/.test(l)) {
      const ops = Object.values(data.ops).filter(
        (o) => o.personId === p.id && o.bookings.some((b) => b.day >= TODAY)
      )
      return {
        parts: [
          text(
            ops.length
              ? `${p.name.split(" ")[0]} has ${ops.length} step(s) booked: ${ops
                  .slice(0, 3)
                  .map(
                    (o) =>
                      `${o.name} on Job ${o.jobId} (${fmtDay(opStart(o)!)})`
                  )
                  .join(", ")}.`
              : `${p.name.split(" ")[0]} has nothing booked from today.`
          ),
        ],
      }
    }
    return {
      parts: [
        text("Here's who is on the floor today."),
        { kind: "widget", spec: { type: "people", show: "today" } },
      ],
    }
  }

  /* Gantt for next week by work centre */
  if (/gantt/.test(l)) {
    const groupBy = /work ?cent|station/.test(l)
      ? "workCentre"
      : /person|people/.test(l)
        ? "person"
        : "job"
    const range = /next week/.test(l)
      ? "nextWeek"
      : /this week/.test(l)
        ? "thisWeek"
        : "twoWeeks"
    return {
      parts: [
        text(
          `Here's the plan for ${range === "nextWeek" ? "next week" : range === "thisWeek" ? "this week" : "the next two weeks"}.`
        ),
        { kind: "widget", spec: { type: "gantt", groupBy, range } },
      ],
    }
  }

  /* What's due / KPI lists */
  if (/due this week|due next week|will miss date|unscheduled/.test(l)) {
    const show = /next week/.test(l)
      ? "dueNextWeek"
      : /miss/.test(l)
        ? "atRisk"
        : /unscheduled/.test(l)
          ? "unscheduled"
          : "dueThisWeek"
    return {
      parts: [
        text("Here's the list."),
        { kind: "widget", spec: { type: "jobs", show } },
      ],
    }
  }

  /* What's on {row} on {day} */
  const on = s.match(/what's on (.+) on (.+?)\??$/i)
  if (on) {
    const day = parseDate(on[2]) ?? TODAY
    const row = on[1]
    const st = matchStation(data, row)
    const p = matchPerson(data, row)
    const ops = Object.values(data.ops).filter(
      (o) =>
        o.bookings.some((b) => b.day === day) &&
        (st ? o.station === st.id : p ? o.personId === p.id : !o.personId)
    )
    return {
      parts: [
        text(
          ops.length
            ? `${row} on ${fmtDay(day)}: ${ops.map((o) => `${o.name} for Job ${o.jobId} (${o.hours} h, ${personName(data, o.personId)})`).join("; ")}.`
            : `Nothing is booked on ${row} on ${fmtDay(day)}.`
        ),
      ],
    }
  }

  /* Add a widget */
  if (/add a widget|add .* to (my )?board|pin/.test(l)) {
    if (/staff|station/.test(l) && !/load/.test(l)) {
      return {
        parts: [
          text(
            "Staff by station comes in a later phase of this prototype. Load by person is on your board instead."
          ),
        ],
      }
    }
    return {
      parts: [text("Added load by person to your board.")],
      addTile: {
        type: "load",
        groupBy: "person",
        range: "thisWeek",
        show: "free",
        showIdle: false,
      },
    }
  }

  return {
    parts: [
      text(
        "In this prototype I can answer the example questions: someone is away, a new job, a fit check, a job, a Gantt, what needs you or who's working."
      ),
      {
        kind: "actions",
        actions: [
          action({
            label: "What needs me?",
            run: { kind: "ask", text: "What needs me?" },
          }),
          action({
            label: "Aroha is sick till the end of the week",
            run: {
              kind: "ask",
              text: "Aroha is sick till the end of the week",
            },
          }),
        ],
      },
    ],
  }
}

export { firstName }
