"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Gantt, type GanttApi } from "@/components/reui/gantt/gantt"
import type { GanttI18nOverrides } from "@/components/reui/gantt/gantt-i18n"
import {
  GanttNav,
  GanttNavNext,
  GanttNavPrev,
  GanttNavToday,
  GanttTitle,
} from "@/components/reui/gantt/gantt-nav"
import type {
  GanttEvent,
  GanttProposedUpdate,
  GanttResource,
  GanttSlotDraft,
} from "@/components/reui/gantt/gantt-types"
import { setGanttClock } from "@/components/reui/gantt/gantt-clock"
import { GanttView } from "@/components/reui/gantt/gantt-view"
import { addDays as addDaysDate, type Locale } from "date-fns"
import { ar, de, es, fr, ja } from "date-fns/locale"

import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import {
  IconChevronDown,
  IconRefresh,
  IconSearch,
  IconX,
} from "@tabler/icons-react"

import { cn } from "@/lib/utils"

import {
  addDays,
  addWorkingDays,
  daysBetween,
  startOfWeek,
  fmtDay,
  isWeekend,
  TODAY,
  type ISODate,
} from "@/lib/dates"
import { isLate, opEnd, opStart, personName, wcName } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type {
  GanttViewSettings,
  GroupBy,
  Operation,
  ShopData,
  WidgetSpec,
} from "@/lib/types"

/* ───────────── Our shop data → ReUI's tree and bars ───────────── */

/** Width of one day column at ReUI's Month scale. */
const DAY_PX = 66

const ROWS_LABEL: Record<GroupBy, string> = {
  job: "Jobs and steps",
  workCentre: "Work centres",
  person: "People",
}

/** "2026-12-07" → local midnight (bars are all-day, half-open). */
const toDate = (iso: ISODate) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}
// The shop's data is as of TODAY: ReUI's Today, now line and "is today" follow it,
// at the real time of day.
setGanttClock(() => {
  const real = new Date()
  const d = toDate(TODAY)
  d.setHours(real.getHours(), real.getMinutes(), real.getSeconds())
  return d
})
const toIso = (date: Date) => {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}` as ISODate
}
const workingDays = (from: ISODate, to: ISODate) =>
  Math.max(1, daysBetween(from, to).filter((d) => !isWeekend(d)).length)

/** Our status colours, drawn in ReUI's tinted-bar style. */
function barColor(d: ShopData, o: Operation) {
  if (o.state === "done") return "var(--color-zinc-400)"
  if (o.state === "on_hold") return "var(--color-zinc-500)"
  if (isLate(d, o)) return "var(--bad)"
  if (o.state === "in_progress") return "var(--warning)"
  return "var(--scheduled)"
}

function groupsOf(d: ShopData, groupBy: GroupBy, jobIds?: string[]) {
  // A chat answer about some jobs shows just those, in the order asked.
  const ops = Object.values(d.ops).filter(
    (o) => !jobIds || jobIds.includes(o.jobId)
  )
  if (groupBy === "job")
    return (
      jobIds
        ? jobIds.map((id) => d.jobs[id]).filter(Boolean)
        : Object.values(d.jobs).sort((a, b) =>
            a.due < b.due ? -1 : a.due > b.due ? 1 : 0
          )
    ).map((j) => ({
      id: `job:${j.id}`,
      title: `Job ${j.id} · ${j.customer}`,
      ops: ops.filter((o) => o.jobId === j.id),
    }))
  const live = ops.filter((o) => o.state !== "done" && o.bookings.length)
  // People and work centres carry this week's booked hours in their title, so
  // the group row says how loaded it is (a % done means nothing for a person).
  const week = new Set(
    daysBetween(startOfWeek(TODAY), addDays(startOfWeek(TODAY), 4))
  )
  const weekHours = (list: Operation[]) =>
    Math.round(
      list.reduce(
        (t, o) =>
          t +
          o.bookings
            .filter((b) => week.has(b.day))
            .reduce((x, b) => x + b.hours, 0),
        0
      ) * 10
    ) / 10
  if (groupBy === "workCentre")
    return d.workCentres.map((w) => {
      const mine = live.filter((o) => o.station === w.id)
      return {
        id: `wc:${w.id}`,
        title: `${w.name} · ${weekHours(mine)} h this week`,
        ops: mine,
      }
    })
  return [
    ...d.people,
    { id: "", name: "Unassigned", capacity: 0, stations: [] },
  ].map((p) => {
    const mine = live.filter((o) => (o.personId ?? "") === p.id)
    return {
      id: `p:${p.id || "none"}`,
      title: p.id
        ? `${p.name} · ${weekHours(mine)} of ${p.capacity * 5} h this week`
        : `${p.name} · ${weekHours(mine)} h this week`,
      ops: mine,
    }
  })
}

function baselineOf(was: Operation | undefined, s: ISODate, e: ISODate) {
  if (!was?.bookings.length) return {}
  const ws = opStart(was)!
  const we = opEnd(was)!
  if (ws === s && we === e) return {}
  return { baselineStart: toDate(ws), baselineEnd: toDate(addDays(we, 1)) }
}

function buildTree(
  d: ShopData,
  groupBy: GroupBy,
  opts: { jobIds?: string[]; before?: ShopData } = {}
) {
  // Read like a real plan: steps in the order they happen (unscheduled last), and
  // groups by when their work starts, groups with nothing scheduled at the end.
  // A chat answer about given jobs keeps the order it was asked in.
  const startOf = (o: Operation) => opStart(o) ?? "9999-12-31"
  const groups = groupsOf(d, groupBy, opts.jobIds)
    .filter((g) => g.ops.length)
    .map((g) => ({
      ...g,
      ops: [...g.ops].sort((a, b) =>
        startOf(a) < startOf(b) ? -1 : startOf(a) > startOf(b) ? 1 : 0
      ),
    }))
  if (groupBy === "job" && !opts.jobIds)
    groups.sort((a, b) => {
      const sa = startOf(a.ops[0])
      const sb = startOf(b.ops[0])
      return sa < sb ? -1 : sa > sb ? 1 : 0
    })
  const resources: GanttResource[] = groups.map((g) => ({
    id: g.id,
    title: g.title,
    children: g.ops.map((o) => ({
      id: o.id,
      title: groupBy === "job" ? o.name : `${o.name} · ${o.jobId}`,
    })),
  }))
  const ids = new Set(groups.flatMap((g) => g.ops.map((o) => o.id)))
  const events: GanttEvent[] = groups.flatMap((g) =>
    g.ops
      .filter((o) => o.bookings.length)
      .map((o): GanttEvent => {
        const s = opStart(o)!
        const e = opEnd(o)!
        const planned = o.budget || o.hours
        return {
          id: o.id,
          title: o.name,
          start: toDate(s),
          end: toDate(addDays(e, 1)),
          allDay: true,
          color: barColor(d, o),
          resourceId: o.id,
          progress:
            o.state === "done"
              ? 100
              : Math.round(Math.min(1, o.actual / planned) * 100),
          draggable: o.state !== "done",
          resizable: o.state !== "done",
          dependencies: o.after.filter(
            (x) => ids.has(x) && d.ops[x]?.bookings.length
          ),
          // A plan preview ghosts where the step sits today behind where it would go.
          ...baselineOf(opts.before?.ops[o.id], s, e),
        }
      })
  )
  return { resources, events }
}

/**
 * i18n presets - each language ships a date-fns `locale` (localizes the axis
 * headers, the nav title, and bar date labels; it also drives the default
 * week start, so a German timeline starts Monday) plus an `i18n` override map
 * for the static strings the locale can't reach (Today, the scale names, the
 * schedule hint). Arabic also flips the chart to right-to-left. English is the
 * built-in default, so it leaves both undefined.
 */
interface DemoLocale {
  id: string
  /** Native language name, shown in the picker. */
  label: string
  locale: Locale | undefined
  dir: "ltr" | "rtl"
  i18n: GanttI18nOverrides | undefined
}

const LOCALES: DemoLocale[] = [
  {
    id: "en",
    label: "English",
    locale: undefined,
    dir: "ltr",
    i18n: undefined,
  },
  {
    id: "de",
    label: "Deutsch",
    locale: de,
    dir: "ltr",
    i18n: {
      labels: {
        today: "Heute",
        scheduleHint: "Zum Planen klicken",
        reorder: "Neu anordnen",
        scales: {
          day: "Tag",
          week: "Woche",
          month: "Monat",
          quarter: "Quartal",
          year: "Jahr",
        },
      },
    },
  },
  {
    id: "fr",
    label: "Français",
    locale: fr,
    dir: "ltr",
    i18n: {
      labels: {
        today: "Aujourd'hui",
        scheduleHint: "Cliquer pour planifier",
        reorder: "Réorganiser",
        scales: {
          day: "Jour",
          week: "Semaine",
          month: "Mois",
          quarter: "Trimestre",
          year: "Année",
        },
      },
    },
  },
  {
    id: "es",
    label: "Español",
    locale: es,
    dir: "ltr",
    i18n: {
      labels: {
        today: "Hoy",
        scheduleHint: "Clic para programar",
        reorder: "Reordenar",
        scales: {
          day: "Día",
          week: "Semana",
          month: "Mes",
          quarter: "Trimestre",
          year: "Año",
        },
      },
    },
  },
  {
    id: "ja",
    label: "日本語",
    locale: ja,
    dir: "ltr",
    i18n: {
      labels: {
        today: "今日",
        scheduleHint: "クリックして予定を追加",
        reorder: "並べ替え",
        scales: {
          day: "日",
          week: "週",
          month: "月",
          quarter: "四半期",
          year: "年",
        },
      },
    },
  },
  {
    id: "ar",
    label: "العربية",
    locale: ar,
    dir: "rtl",
    i18n: {
      labels: {
        today: "اليوم",
        scheduleHint: "انقر لإضافة جدول",
        reorder: "إعادة ترتيب",
        scales: {
          day: "يوم",
          week: "أسبوع",
          month: "شهر",
          quarter: "ربع سنوي",
          year: "سنة",
        },
      },
    },
  },
]

/** Display time zones - all timeline math and rendering happen in the chosen
 *  zone, so switching it re-anchors every bar to that zone's calendar days. */
const TIME_ZONES: Array<{ id: string; label: string; value?: string }> = [
  { id: "local", label: "Browser" },
  { id: "ny", label: "New York", value: "America/New_York" },
  { id: "london", label: "London", value: "Europe/London" },
  { id: "tokyo", label: "Tokyo", value: "Asia/Tokyo" },
  { id: "kolkata", label: "Kolkata", value: "Asia/Kolkata" },
]

/**
 * Steps booked on a day that is over capacity, for their person or their work
 * centre, with a plain sentence saying which. Done work doesn't count.
 */
function overloads(d: ShopData) {
  const out = new Map<string, string[]>()
  const live = Object.values(d.ops).filter((o) => o.state !== "done")
  const add = (
    key: (o: Operation) => string | undefined,
    cap: (k: string) => number,
    say: (k: string, h: number, c: number, day: ISODate) => string
  ) => {
    const sum = new Map<string, number>()
    for (const o of live)
      for (const b of o.bookings) {
        const k = key(o)
        if (!k) continue
        sum.set(`${k}|${b.day}`, (sum.get(`${k}|${b.day}`) ?? 0) + b.hours)
      }
    for (const o of live)
      for (const b of o.bookings) {
        const k = key(o)
        if (!k) continue
        const h = Math.round((sum.get(`${k}|${b.day}`) ?? 0) * 10) / 10
        const c = cap(k)
        if (c > 0 && h > c)
          out.set(o.id, [...(out.get(o.id) ?? []), say(k, h, c, b.day)])
      }
  }
  add(
    (o) => o.personId,
    (k) => d.people.find((p) => p.id === k)?.capacity ?? 0,
    (k, h, c, day) =>
      `${personName(d, k)} has ${h} h on ${fmtDay(day).replace(",", "")} (${c} h day)`
  )
  add(
    (o) => o.station,
    (k) => d.workCentres.find((w) => w.id === k)?.capacity ?? 0,
    (k, h, c, day) =>
      `${wcName(d, k)} is booked ${h} of ${c} h on ${fmtDay(day).replace(",", "")}`
  )
  return out
}

/** Short day label: "Wed 2 Dec". */
const day = (iso: ISODate) => fmtDay(iso).replace(",", "")

/**
 * What someone hovering a bar wants to know: which step of which job, where it
 * stands, who has it and where, when, how much is done, and what it waits on.
 */
function StepTooltip({
  data,
  opId,
  warnings,
}: {
  data: ShopData
  opId: string
  /** Over-capacity notes for this step's day(s). */
  warnings?: string[]
}) {
  const o = data.ops[opId]
  if (!o) return null
  const job = data.jobs[o.jobId]
  const s = opStart(o)
  const e = opEnd(o)
  const planned = o.budget || o.hours
  const pct =
    o.state === "done" ? 100 : Math.round(Math.min(1, o.actual / planned) * 100)
  const late = o.state !== "done" && isLate(data, o)
  const status =
    o.state === "done"
      ? { label: "Done", dot: "bg-ok" }
      : o.state === "on_hold"
        ? {
            label: `On hold${o.holdReason ? ` · ${o.holdReason}` : ""}`,
            dot: "bg-muted-foreground",
          }
        : late
          ? { label: "Will finish after the due date", dot: "bg-bad" }
          : o.state === "in_progress"
            ? { label: `In progress · ${pct}% done`, dot: "bg-warning" }
            : { label: "Not started", dot: "bg-background/50" }
  const waiting = o.after
    .map((id) => data.ops[id])
    .filter((p) => p && p.state !== "done")
  const missing = data.materials.filter(
    (m) => m.opId === o.id && m.state !== "received"
  )
  const hours = (h: number) => `${Math.round(h * 10) / 10} h`
  return (
    <div className="flex max-w-72 flex-col gap-1.5 py-0.5 text-left">
      <div>
        <div className="font-medium">
          {o.name} · Job {o.jobId}
        </div>
        {job && <div className="opacity-70">{job.customer}</div>}
      </div>
      <div className="flex items-center gap-1.5">
        <span
          aria-hidden
          className={cn("size-1.5 shrink-0 rounded-full", status.dot)}
        />
        {status.label}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        <span className="opacity-60">Who</span>
        <span>
          {o.personId ? personName(data, o.personId) : "Unassigned"} ·{" "}
          {wcName(data, o.station)}
        </span>
        {s && e && (
          <>
            <span className="opacity-60">When</span>
            <span>{s === e ? day(s) : `${day(s)} – ${day(e)}`}</span>
          </>
        )}
        <span className="opacity-60">Hours</span>
        <span>
          {o.actual > 0 || o.state === "done"
            ? `${hours(o.actual)} of ${hours(planned)}`
            : `${hours(planned)} planned`}
        </span>
        {job && (
          <>
            <span className="opacity-60">Due</span>
            <span className={cn(late && "font-medium text-bad")}>
              {day(job.due)}
            </span>
          </>
        )}
      </div>
      {waiting.length > 0 && (
        <div className="opacity-80">
          Waits for {waiting.map((p) => p.name).join(", ")}
        </div>
      )}
      {[...new Set(warnings ?? [])].map((w) => (
        <div key={w} className="flex items-start gap-1.5 font-medium">
          <span
            aria-hidden
            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-bad"
          />
          {w}
        </div>
      ))}
      {missing.map((m) => (
        <div key={m.id} className="opacity-80">
          {m.name}:{" "}
          {m.state === "ordered" && m.eta
            ? `ordered, arrives ${day(m.eta)}`
            : "not ordered yet"}
        </div>
      ))}
    </div>
  )
}

/** Every option's default; "Reset to defaults" returns here. */
export const GANTT_VIEW_DEFAULTS: GanttViewSettings = {
  fullHeight: false,
  rowCheckboxes: false,
  summaryBars: true,
  zoomControl: true,
  offscreenIndicators: true,
  infiniteScroll: true,
  nowIndicator: true,
  offDays: true, // the shop is closed at weekends
  dragCreate: true,
  displayScheduleHint: true,
  barLabel: "inside",
  timelineLines: "vertical",
  drag: true,
  resize: true,
  selectSlot: true,
  localeId: "en",
  timeZoneId: "local",
}

type Flag = {
  [K in keyof GanttViewSettings]: GanttViewSettings[K] extends boolean
    ? K
    : never
}[keyof GanttViewSettings]

const DISPLAY: [Flag, string][] = [
  ["rowCheckboxes", "Row checkboxes"],
  ["summaryBars", "Summary bars"],
  ["zoomControl", "Zoom control"],
  ["offscreenIndicators", "Off-screen chips"],
  ["infiniteScroll", "Infinite scroll"],
  ["nowIndicator", "Now indicator"],
  ["offDays", "Mark off days"],
]
const BEHAVIOR: [Flag, string][] = [
  ["drag", "Drag to move"],
  ["resize", "Resize"],
  ["selectSlot", "Select slot"],
  ["dragCreate", "Drag to create"],
  ["displayScheduleHint", "Schedule hint"],
]

/**
 * The Gantt's view options as items of its block menu (⋯): one submenu per group,
 * the same groups ReUI's Settings popover had.
 */
export function GanttViewMenu({
  value,
  onChange,
}: {
  value?: Partial<GanttViewSettings>
  onChange: (next: Partial<GanttViewSettings> | undefined) => void
}) {
  const v = { ...GANTT_VIEW_DEFAULTS, ...value }
  const set = (patch: Partial<GanttViewSettings>) =>
    onChange({ ...value, ...patch })
  const flags = (list: [Flag, string][]) =>
    list.map(([k, label]) => (
      <DropdownMenuCheckboxItem
        key={k}
        checked={v[k]}
        onCheckedChange={(on: boolean) => set({ [k]: on })}
      >
        {label}
      </DropdownMenuCheckboxItem>
    ))
  return (
    <>
      <DropdownMenuCheckboxItem
        checked={v.fullHeight}
        onCheckedChange={(on: boolean) => set({ fullHeight: on })}
      >
        Full height
      </DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>Display</DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          {flags(DISPLAY)}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>Behavior</DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          {flags(BEHAVIOR)}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>Style</DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Bar label</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={v.barLabel}
              onValueChange={(x) =>
                set({ barLabel: x as GanttViewSettings["barLabel"] })
              }
            >
              <DropdownMenuRadioItem value="inside">
                Inside
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="outside">
                Outside
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="auto">Auto</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Grid lines</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={v.timelineLines}
              onValueChange={(x) =>
                set({ timelineLines: x as GanttViewSettings["timelineLines"] })
              }
            >
              <DropdownMenuRadioItem value="vertical">
                Vertical
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="both">Both</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="none">None</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>Region</DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Language</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={v.localeId}
              onValueChange={(x) => set({ localeId: String(x) })}
            >
              {LOCALES.map((l) => (
                <DropdownMenuRadioItem key={l.id} value={l.id}>
                  {l.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Time zone</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={v.timeZoneId}
              onValueChange={(x) => set({ timeZoneId: String(x) })}
            >
              {TIME_ZONES.map((t) => (
                <DropdownMenuRadioItem key={t.id} value={t.id}>
                  {t.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem disabled={!value} onClick={() => onChange(undefined)}>
        <IconRefresh />
        Reset view to defaults
      </DropdownMenuItem>
    </>
  )
}

export function ReuiGantt({
  data,
  spec,
  place = "board",
  readOnly = false,
  before,
  onCollapse,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "gantt" }>
  place?: "board" | "chat" | "card"
  /** No dragging, resizing or scheduling (cards, and plan previews). */
  readOnly?: boolean
  /** The data before a pending plan: moved steps show where they were. */
  before?: ShopData
  /** Groups were folded or unfolded (the collapsed ids, for this grouping). */
  onCollapse?: (groupBy: GroupBy, ids: string[]) => void
}) {
  const compact = place !== "board"
  const send = useShop((s) => s.send)
  const applyMove = useShop((s) => s.applyMove)
  const tree = useMemo(
    () => buildTree(data, spec.groupBy, { jobIds: spec.jobIds, before }),
    [data, spec.groupBy, spec.jobIds, before]
  )
  // Over-capacity steps: outlined on the board, explained in their tooltip.
  const over = useMemo(() => overloads(data), [data])
  // Outside the job view a job's steps sit on different rows, so its arrows
  // would cross the whole chart: show them only for the bar in hand.
  const [hoverId, setHoverId] = useState<string | null>(null)
  // Quick filter: a group that matches keeps all its rows; otherwise only the
  // rows that match stay, and groups left empty drop out.
  const [query, setQuery] = useState("")
  const { resources, events } = useMemo(() => {
    const q = query.trim().toLowerCase()
    const calm =
      spec.groupBy === "job"
        ? tree.events
        : tree.events.map((e) => ({
            ...e,
            dependencies:
              hoverId == null
                ? []
                : e.id === hoverId
                  ? e.dependencies
                  : (e.dependencies ?? []).filter((x) => x === hoverId),
          }))
    if (!q) return { resources: tree.resources, events: calm }
    const hit = (t: string) => t.toLowerCase().includes(q)
    const resources = tree.resources.flatMap((g) => {
      if (hit(g.title)) return [g]
      const kids = (g.children ?? []).filter((c) => hit(c.title))
      return kids.length ? [{ ...g, children: kids }] : []
    })
    const keep = new Set(
      resources.flatMap((g) => (g.children ?? []).map((c) => c.id))
    )
    return {
      resources,
      events: calm.filter((e) => keep.has(String(e.resourceId))),
    }
  }, [tree, query, hoverId, spec.groupBy])
  const apiRef = useRef<GanttApi | null>(null)

  // Folded groups, kept per grouping and saved with the tile on the board.
  const [folds, setFolds] = useState(spec.collapsed ?? {})
  const collapsed = folds[spec.groupBy] ?? []
  const setCollapsed = (ids: string[]) => {
    setFolds((f) => ({ ...f, [spec.groupBy]: ids }))
    onCollapse?.(spec.groupBy, ids)
  }
  const groupIds = resources.map((r) => r.id)
  // In chat the chart is as tall as its rows (≈2.6rem each), within limits.
  const rowCount = resources.reduce(
    (n, r) =>
      n + 1 + (collapsed.includes(r.id) ? 0 : (r.children?.length ?? 0)),
    0
  )
  const chatHeight = Math.min(460, Math.max(240, 130 + rowCount * 42))
  const allCollapsed =
    groupIds.length > 0 && groupIds.every((id) => collapsed.includes(id))

  // The chat points at a step: select its bar (opening its group if folded);
  // a click also jumps to its date and brings the Gantt into view.
  const rootRef = useRef<HTMLDivElement>(null)
  // The opening view depends on how wide the timeline is, so measure first.
  const [boardWidth, setBoardWidth] = useState(0)
  useLayoutEffect(() => {
    const w = rootRef.current?.clientWidth ?? 0
    if (w) setBoardWidth(w)
  }, [])
  const live = useRef({ events, resources, collapsed })
  useEffect(() => {
    live.current = { events, resources, collapsed }
  })
  // Hovering a person in Load by person picks out all their bars here.
  useEffect(() => {
    if (place !== "board") return
    return useShop.subscribe((st, prev) => {
      if (st.focusPerson === prev.focusPerson) return
      const api = apiRef.current
      if (!api) return
      const who = st.focusPerson
      if (!who) return api.clearSelection()
      const keys = api
        .getOccurrences()
        .filter(
          (o) =>
            (st.data.ops[String(o.eventId)]?.personId ?? "unassigned") === who
        )
        .map((o) => o.key)
      api.select({ eventKeys: keys })
    })
  }, [place])
  useEffect(() => {
    if (place !== "board") return
    return useShop.subscribe((st, prev) => {
      if (st.focusOp === prev.focusOp) return
      const api = apiRef.current
      if (!api) return
      const f = st.focusOp
      if (!f) return api.clearSelection()
      const { events, resources, collapsed } = live.current
      const ev = events.find((e) => e.id === f.opId)
      if (!ev) return
      const group = resources.find((r) =>
        r.children?.some((c) => c.id === f.opId)
      )
      if (group && collapsed.includes(group.id))
        setFolds((fo) => ({
          ...fo,
          [spec.groupBy]: collapsed.filter((id) => id !== group.id),
        }))
      /** Centre an element inside every scroller of the Gantt that holds it. */
      const centre = (el: HTMLElement) => {
        const root = rootRef.current
        for (
          let sc = el.parentElement;
          sc && sc !== root;
          sc = sc.parentElement
        ) {
          const cs = getComputedStyle(sc)
          const r = el.getBoundingClientRect()
          const b = sc.getBoundingClientRect()
          // Instant inside the Gantt: nested smooth scrolls cancel each other.
          if (
            /(auto|scroll)/.test(cs.overflowY) &&
            sc.scrollHeight > sc.clientHeight + 2
          )
            sc.scrollTop += r.top - b.top - sc.clientHeight / 2 + r.height / 2
          if (
            /(auto|scroll)/.test(cs.overflowX) &&
            sc.scrollWidth > sc.clientWidth + 2
          )
            sc.scrollLeft += r.left - b.left - sc.clientWidth / 3
        }
      }
      const reveal = (tries: number) => {
        const occ = api
          .getOccurrences()
          .find((o) => String(o.eventId) === f.opId)
        if (occ) api.selectEvent(occ.key)
        if (!f.reveal) return
        const root = rootRef.current
        // The bar can only be centred once it's rendered; if the step is outside
        // the loaded range, move there first and look again.
        requestAnimationFrame(() => {
          const bar = root?.querySelector<HTMLElement>(
            "[data-slot=gantt-bar][data-selected]"
          )
          if (!bar) {
            if (tries > 0) {
              api.goTo(ev.start)
              setTimeout(() => reveal(tries - 1), 120)
            }
            return
          }
          centre(bar)
          root?.scrollIntoView({
            block: "nearest",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "auto"
              : "smooth",
          })
          root
            ?.querySelectorAll<HTMLElement>(
              `[data-gantt-row-id="${CSS.escape(f.opId)}"]`
            )
            .forEach((el) => {
              el.classList.remove("gantt-flash")
              void el.offsetWidth // restart the animation on repeat clicks
              el.classList.add("gantt-flash")
            })
        })
      }
      // After a folded group opens, select the bar; on a click, also bring it to
      // the middle of the Gantt (and the page) and flash its row.
      setTimeout(() => reveal(1), 60)
    })
  }, [place, spec.groupBy])
  // View options live on the tile and are changed from the block's ⋯ menu.
  const view = { ...GANTT_VIEW_DEFAULTS, ...spec.view }
  const activeLocale =
    LOCALES.find((entry) => entry.id === view.localeId) ?? LOCALES[0]
  const activeTimeZone =
    TIME_ZONES.find((entry) => entry.id === view.timeZoneId) ?? TIME_ZONES[0]

  /** A drag or resize becomes a real change: logged in Board changes, with Undo. */
  const commit = (opId: string, to: ISODate, days: number, verb: string) => {
    const o = data.ops[opId]
    if (!o) return false
    const start = isWeekend(to) ? addWorkingDays(to, 1) : to
    const title =
      verb === "Resize"
        ? `${o.name} (Job ${o.jobId}) over ${days} ${days === 1 ? "day" : "days"} from ${fmtDay(start)}`
        : `Move ${o.name} (Job ${o.jobId}) to ${fmtDay(start)}`
    applyMove(title, [{ kind: "move", opId, to: start, days }], title)
    return true
  }
  const onEventUpdate = (u: GanttProposedUpdate) => {
    const o = data.ops[String(u.event.id)]
    if (!o) return false
    const from = toIso(u.start)
    const last = toIso(addDaysDate(u.end, -1))
    // A move keeps the step's working days; a resize spreads its hours over the new span.
    const days =
      u.source === "drag" || u.source === "keyboard"
        ? Math.max(1, o.bookings.length)
        : workingDays(from, last)
    return commit(
      o.id,
      from,
      days,
      u.source.startsWith("resize") ? "Resize" : "Move"
    )
  }
  // Steps start on working days only.
  const canDropEvent = (u: GanttProposedUpdate) => !isWeekend(toIso(u.start))

  // An unscheduled step accepts one schedule: the hint tile or a dragged range.
  const canSelectSlot = (slot: GanttSlotDraft) =>
    !!slot.resourceId &&
    !!data.ops[slot.resourceId] &&
    !data.ops[slot.resourceId].bookings.length
  const handleSelectSlot = (slot: GanttSlotDraft) => {
    if (!slot.resourceId) return
    const from = toIso(slot.start)
    const last = toIso(addDaysDate(slot.end, -1))
    commit(
      slot.resourceId,
      from,
      workingDays(from, last < from ? from : last),
      "Move"
    )
  }

  return (
    <div
      // Native look: every inner rule uses our hairline tone, not ReUI's border grey.
      ref={rootRef}
      onPointerOver={(e) => {
        if (spec.groupBy === "job") return
        const id =
          (e.target as HTMLElement)
            .closest<HTMLElement>("[data-slot=gantt-bar]")
            ?.getAttribute("data-event-id") ?? null
        if (id !== hoverId) setHoverId(id)
      }}
      onPointerLeave={() => hoverId && setHoverId(null)}
      // The bar the chat points at gets a clear outline, not ReUI's faint tint.
      className="w-full overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 [&_*]:border-foreground/[0.07] [&_[data-slot=gantt-bar][data-selected]]:ring-2 [&_[data-slot=gantt-bar][data-selected]]:ring-foreground/70 [&_[data-slot=gantt-bar][data-selected]]:ring-offset-1 [&_[data-slot=gantt-bar][data-selected]]:ring-offset-card"
      style={compact ? { height: chatHeight } : undefined}
      dir={activeLocale.dir}
    >
      <div>
        <div>
          {/* Over-capacity steps get a dashed red outline (ids are our own op ids). */}
          {over.size > 0 && (
            <style>
              {[...over.keys()]
                .map(
                  (id) =>
                    `[data-event-id="${id.replace(/"/g, '\\"')}"]{outline:1.5px dashed var(--bad);outline-offset:1px}`
                )
                .join("")}
            </style>
          )}
          {compact || boardWidth > 0 ? (
            <Gantt
              key={spec.groupBy}
              events={events}
              onEventsChange={() => {}}
              resources={resources}
              defaultScale="month"
              defaultDate={toDate(spec.window?.from ?? TODAY)}
              weekStartsOn={1}
              treeHeaderActions={
                groupIds.length > 1 ? (
                  // One chevron for every group, in line with the rows' own chevrons.
                  <button
                    type="button"
                    aria-label={allCollapsed ? "Expand all" : "Collapse all"}
                    aria-expanded={!allCollapsed}
                    title={allCollapsed ? "Expand all" : "Collapse all"}
                    onClick={() => setCollapsed(allCollapsed ? [] : groupIds)}
                    className="flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <IconChevronDown
                      aria-hidden
                      className={cn(
                        "size-3.5 transition-transform duration-150 ease-out motion-reduce:transition-none",
                        allCollapsed && "-rotate-90 rtl:rotate-90"
                      )}
                    />
                  </button>
                ) : undefined
              }
              treeHeaderFilter={
                compact ? undefined : (
                  // No fill: the icon sits in the chevron gutter and the text lines up with the labels.
                  <label className="flex h-6 w-full items-center gap-1 text-xs text-muted-foreground">
                    <span className="flex w-5 shrink-0 justify-center">
                      <IconSearch className="size-3.5" aria-hidden />
                    </span>
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                      placeholder={`Filter ${ROWS_LABEL[spec.groupBy].toLowerCase()}`}
                      aria-label="Filter rows"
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
                )
              }
              renderEventTooltip={({ occurrence }) => (
                <StepTooltip
                  data={data}
                  opId={String(occurrence.event.id)}
                  warnings={over.get(String(occurrence.event.id))}
                />
              )}
              getSummaryProgress={
                spec.groupBy === "job" ? undefined : () => null
              }
              initialCenter={
                compact
                  ? "now"
                  : // Today sits ~1.5 days in from the left whatever the width:
                    // a glimpse of last week, most of the screen for what's ahead.
                    new Date(
                      toDate(TODAY).getTime() +
                        Math.max(
                          0,
                          (boardWidth - (compact ? 168 : 240)) / DAY_PX / 2 -
                            1.5
                        ) *
                          864e5
                    )
              }
              renderNoResources={() => (
                <p className="px-4 py-8 text-sm text-muted-foreground">
                  {query.trim() ? (
                    <>
                      Nothing matches “{query.trim()}”.{" "}
                      <button
                        type="button"
                        className="text-foreground underline underline-offset-2"
                        onClick={() => setQuery("")}
                      >
                        Clear the filter
                      </button>
                    </>
                  ) : (
                    "Nothing scheduled to show."
                  )}
                </p>
              )}
              collapsedGroups={collapsed}
              onCollapsedGroupsChange={setCollapsed}
              onEventUpdate={onEventUpdate}
              canDropEvent={canDropEvent}
              onEventClick={(occ) =>
                send(
                  `Tell me about job ${data.ops[String(occ.event.id)]?.jobId}`
                )
              }
              apiRef={apiRef}
              locale={activeLocale.locale}
              i18n={{
                ...activeLocale.i18n,
                labels: {
                  ...activeLocale.i18n?.labels,
                  // The tree header names what the rows are (English only; other
                  // languages keep ReUI's own word).
                  ...(activeLocale.id === "en" && {
                    resources: ROWS_LABEL[spec.groupBy],
                  }),
                },
              }}
              timeZone={activeTimeZone.value}
              treePanel={{ width: compact ? 168 : 240 }}
              rowCheckboxes={view.rowCheckboxes}
              summaryBars={view.summaryBars}
              zoomControl={view.zoomControl}
              offscreenIndicators={view.offscreenIndicators}
              infiniteScroll={view.infiniteScroll}
              nowIndicator={view.nowIndicator}
              offDays={view.offDays}
              dragCreate={view.dragCreate}
              displayScheduleHint={view.displayScheduleHint}
              barLabel={view.barLabel}
              timelineLines={view.timelineLines}
              interactions={
                readOnly
                  ? { drag: false, resize: false, selectSlot: false }
                  : {
                      drag: view.drag,
                      resize: view.resize,
                      selectSlot: view.selectSlot,
                    }
              }
              canSelectSlot={canSelectSlot}
              onSelectSlot={handleSelectSlot}
              className={
                compact
                  ? "h-full w-full"
                  : view.fullHeight
                    ? // Focus: fills the screen below the app bar and the block title.
                      "h-[calc(100dvh-11rem)] min-h-[420px] w-full"
                    : // On the board it shares the page, so the overview stays in reach.
                      "h-[90vh] min-h-[570px] w-full"
              }
            >
              {compact ? (
                // In chat: just where you are and how to move - title, then ‹ Today ›.
                <GanttNav className="flex-nowrap gap-1 py-1.5 ps-4 pe-2">
                  <GanttTitle className="min-w-0 truncate text-sm" />
                  <div className="grow" />
                  <GanttNavPrev />
                  <GanttNavToday />
                  <GanttNavNext />
                </GanttNav>
              ) : (
                // Settings live in the block's ⋯ menu; the bar keeps only navigation.
                <GanttNav />
              )}
              <GanttView />
            </Gantt>
          ) : null}
        </div>
      </div>
    </div>
  )
}
