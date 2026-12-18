import type { ISODate, RangeKey } from "./dates"

/* ───────────────────────── Shop data (mirrors what the ERP holds) ───────────────────────── */

export type Priority = "urgent" | "high" | "medium" | "low"

export type Person = {
  id: string
  name: string
  capacity: number // hours per working day
  stations: string[] // work-centre ids they are qualified for
}

export type WorkCentre = {
  id: string
  name: string
  capacity: number // hours per working day
}

export type Job = {
  id: string // "81126"
  customer: string
  due: ISODate
  priority: Priority
  name?: string
  seq?: number // display order for ties
}

export type OpState = "not_started" | "in_progress" | "done" | "on_hold"

export type Booking = { day: ISODate; hours: number }

export type Operation = {
  id: string
  jobId: string
  name: string
  station: string // work-centre id
  personId?: string
  hours: number
  bookings: Booking[] // empty = unscheduled
  actual: number
  budget: number
  state: OpState
  holdReason?: string
  after: string[] // op ids this one waits for
}

export type MaterialState = "needed" | "ordered" | "received"

export type Material = {
  id: string
  jobId: string
  name: string
  qty: number
  unit: string
  state: MaterialState
  eta?: ISODate
  opId?: string // the step that needs it
  supplier?: string
}

export type Absence = { personId: string; day: ISODate }

export type ShopData = {
  people: Person[]
  workCentres: WorkCentre[]
  jobs: Record<string, Job>
  ops: Record<string, Operation>
  materials: Material[]
  absences: Absence[]
}

/* ───────────────────────── Changes, plans, undo ───────────────────────── */

export type Change =
  | { kind: "absence"; personId: string; days: ISODate[] }
  | { kind: "reassign"; opId: string; to?: string }
  /** Start the step on `to`; with `days`, spread its hours over that many working days (a resize). */
  | { kind: "move"; opId: string; to: ISODate; days?: number }
  | { kind: "hold"; opId: string; reason?: string }
  | { kind: "priority"; jobId: string; priority: Priority }
  | { kind: "createJob"; job: Job; ops: Operation[] }

export type Patch = {
  ops: Record<string, Operation | null>
  jobs: Record<string, Job | null>
  absences?: Absence[]
}

export type PlanStatus =
  "pending" | "applied" | "refused" | "simulated" | "cancelled"

export type Plan = {
  id: string
  title: string
  lines: string[]
  changes: Change[]
  effect: string // "5 change(s) · no job slips"
  status: PlanStatus
  logId?: string
}

/* ───────────────────────── Widgets ───────────────────────── */

export type GroupBy = "job" | "workCentre" | "person"

/** The Gantt's view options, kept on its tile. */
export type GanttViewSettings = {
  /** Board only: fill the screen instead of a capped height. */
  fullHeight: boolean
  rowCheckboxes: boolean
  summaryBars: boolean
  zoomControl: boolean
  offscreenIndicators: boolean
  infiniteScroll: boolean
  nowIndicator: boolean
  offDays: boolean
  dragCreate: boolean
  displayScheduleHint: boolean
  barLabel: "inside" | "outside" | "auto"
  timelineLines: "vertical" | "both" | "none"
  drag: boolean
  resize: boolean
  selectSlot: boolean
  localeId: string
  timeZoneId: string
}

export type WidgetSpec =
  | { type: "kpis"; range: Extract<RangeKey, "thisWeek" | "nextWeek"> }
  | {
      type: "load"
      groupBy: GroupBy
      range: RangeKey
      show: "free" | "percent"
      showIdle: boolean
      window?: { from: ISODate; to: ISODate }
      rowIds?: string[]
      title?: string
    }
  | {
      type: "gantt"
      groupBy: GroupBy
      range: RangeKey
      window?: { from: ISODate; to: ISODate }
      jobIds?: string[]
      title?: string
      /** Row order the user dragged into place, kept per grouping (row ids). */
      rowOrder?: Partial<Record<GroupBy, string[]>>
      /** Groups folded to their summary strip, per grouping. */
      collapsed?: Partial<Record<GroupBy, string[]>>
      /** Render with the ReUI Gantt component instead of our own. */
      engine?: "reui"
      /** View options from the block's ⋯ menu (display, behaviour, style, region). */
      view?: Partial<GanttViewSettings>
    }
  | { type: "attention"; severity: "all" | "critical" }
  | { type: "people"; show: "now" | "today" }
  | {
      type: "jobs"
      show: "dueThisWeek" | "dueNextWeek" | "atRisk" | "unscheduled" | "open"
    }

export type BoardTile = {
  id: string
  spec: WidgetSpec
  width: "full" | "half"
  updatedAt: number
}

/* ───────────────────────── Needs you ───────────────────────── */

export type Severity = "critical" | "warning" | "info"

export type CardAction = {
  label: string
  primary?: boolean
  effect?: string // shown under the primary / as tooltip
  changes?: Change[]
  simulated?: string // e.g. "Told the customer (simulated)"
  pending?: string // feature not in this phase
  dismiss?: boolean
  disabledReason?: string
}

export type ShopCard = {
  id: string
  type: string
  severity: Severity
  title: string
  detail: string
  time: string
  actions: CardAction[]
  nothingCanSave?: string
  widget?: WidgetSpec
  handled?: { what: string; logId?: string }
}

/* ───────────────────────── Activity ───────────────────────── */

export type Source = "click" | "voice" | "chat" | "assistant" | "agent" | "shop"

export type LogEntry = {
  id: string
  source: Source
  agent?: string
  command: string
  status: "ok" | "error" | "proposed" | "undone"
  ms: number
  time: string // hh:mm:ss
  summary: string
  result?: string
  undo?: Patch
  cardId?: string
}

/* ───────────────────────── Chat ───────────────────────── */

export type ChatActionDef = {
  id: string
  label: string
  primary?: boolean
  effect?: string
  run:
    | { kind: "applyPlan"; planId: string }
    | { kind: "cancelPlan"; planId: string }
    | { kind: "undo"; logId: string }
    | { kind: "ask"; text: string }
    | { kind: "createJob"; formId: string }
    | { kind: "openForm"; formId: string }
  used?: boolean
}

export type Part =
  | { kind: "text"; text: string }
  | { kind: "plan"; planId: string }
  | {
      kind: "widget"
      spec: WidgetSpec
      overlayPlanId?: string
      title?: string
      subtitle?: string
    }
  | { kind: "actions"; actions: ChatActionDef[] }
  | { kind: "jobForm"; formId: string }
  | { kind: "fit"; fit: FitResult }
  | { kind: "note"; tone: "warning" | "plain"; text: string }
  /** The visit catch-up ("While you were away"), read from the store's catchUp. */
  | { kind: "catchUp" }

export type ChatMessage = {
  id: string
  role: "user" | "assistant" | "divider"
  via?: "voice" | "button"
  parts: Part[]
  time: number
  pending?: boolean
}

export type Chat = {
  id: string
  title: string
  messages: ChatMessage[]
  updatedAt: number
}

/* ───────────────────────── Job creation ───────────────────────── */

export type DraftStep = {
  id: string
  station: string
  hours: number | ""
  personId?: string // undefined = auto
  after: string[]
  read?: string
  placed?: { from: ISODate; to: ISODate; personId?: string }
}

export type JobDraft = {
  id: string
  name: string
  customer: string
  due: ISODate | ""
  priority: Priority
  notes: string
  steps: DraftStep[]
  source?: "message" | "template" | "closest" | "empty"
  status: "open" | "submitted" | "cancelled"
}

export type FitResult = {
  feasible: boolean
  name: string
  hours: number
  due: ISODate
  start?: ISODate
  finish?: ISODate
  spare?: number
  reason?: string
  basis: string
  placements: {
    station: string
    personId?: string
    day: ISODate
    hours: number
  }[]
}

/* ───────────────────────── Catch-up ───────────────────────── */

export type CatchUpItem = {
  id: string
  label:
    | "Applied"
    | "Auto-applied"
    | "Proposed"
    | "Undone"
    | "New card"
    | "Recommended"
    | "No floor fix"
  text: string
  time: string
  cardId?: string
}
