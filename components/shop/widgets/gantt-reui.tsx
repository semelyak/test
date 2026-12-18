"use client"

import { useMemo, useRef, useState } from "react"
import { Gantt, type GanttApi } from "@/components/reui/gantt/gantt"
import type { GanttI18nOverrides } from "@/components/reui/gantt/gantt-i18n"
import {
  GanttNav,
  GanttNavNext,
  GanttNavPrev,
  GanttNavToday,
  GanttTitle,
  GanttToolbar,
} from "@/components/reui/gantt/gantt-nav"
import type {
  GanttEvent,
  GanttInteractions,
  GanttProposedUpdate,
  GanttResource,
  GanttSlotDraft,
} from "@/components/reui/gantt/gantt-types"
import { setGanttClock } from "@/components/reui/gantt/gantt-clock"
import { GanttView } from "@/components/reui/gantt/gantt-view"
import { addDays as addDaysDate, type Locale } from "date-fns"
import { ar, de, es, fr, ja } from "date-fns/locale"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  IconFoldDown,
  IconFoldUp,
  IconRefresh,
  IconSettings,
} from "@tabler/icons-react"

import {
  addDays,
  addWorkingDays,
  daysBetween,
  fmtDay,
  isWeekend,
  TODAY,
  type ISODate,
} from "@/lib/dates"
import { isLate, opEnd, opStart } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { GroupBy, Operation, ShopData, WidgetSpec } from "@/lib/types"

/* ───────────── Our shop data → ReUI's tree and bars ───────────── */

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
  if (groupBy === "workCentre")
    return d.workCentres.map((w) => ({
      id: `wc:${w.id}`,
      title: w.name,
      ops: live.filter((o) => o.station === w.id),
    }))
  return [
    ...d.people,
    { id: "", name: "Unassigned", capacity: 0, stations: [] },
  ].map((p) => ({
    id: `p:${p.id || "none"}`,
    title: p.name,
    ops: live.filter((o) => (o.personId ?? "") === p.id),
  }))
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
  const groups = groupsOf(d, groupBy, opts.jobIds).filter((g) => g.ops.length)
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

/** Every toggle's default; the Reset button returns the demo here. */
const SETTINGS_DEFAULTS = {
  rowCheckboxes: false,
  summaryBars: true,
  zoomControl: true,
  offscreenIndicators: true,
  infiniteScroll: true,
  nowIndicator: true,
  offDays: true, // the shop is closed at weekends
  dragCreate: true,
  displayScheduleHint: true,
  barLabel: "inside" as "inside" | "outside" | "auto",
  timelineLines: "vertical" as "vertical" | "both" | "none",
  interactions: { drag: true, resize: true, selectSlot: true },
  localeId: "en",
  timeZoneId: "local",
}

/** One labeled switch row inside a settings tab. */
function SettingSwitch({
  id,
  label,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  checked: boolean
  onCheckedChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

/** One labeled radio row inside a settings tab. */
function SettingRadio({
  id,
  value,
  label,
}: {
  id: string
  value: string
  label: string
}) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <RadioGroupItem value={value} id={id} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  )
}

/** One labeled select row - the language and time-zone pickers. */
function SettingSelect({
  id,
  label,
  value,
  options,
  onValueChange,
}: {
  id: string
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onValueChange: (value: string) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
      <Select value={value} onValueChange={(v) => v && onValueChange(v)}>
        <SelectTrigger id={id} size="sm" className="w-36">
          {/* Base UI's Value renders the raw value string by default; the
              selected option's label reads better here. */}
          <SelectValue>
            {options.find((option) => option.value === value)?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

interface SettingsMenuProps {
  rowCheckboxes: boolean
  onRowCheckboxesChange: (value: boolean) => void
  summaryBars: boolean
  onSummaryBarsChange: (value: boolean) => void
  zoomControl: boolean
  onZoomControlChange: (value: boolean) => void
  offscreenIndicators: boolean
  onOffscreenIndicatorsChange: (value: boolean) => void
  infiniteScroll: boolean
  onInfiniteScrollChange: (value: boolean) => void
  nowIndicator: boolean
  onNowIndicatorChange: (value: boolean) => void
  offDays: boolean
  onOffDaysChange: (value: boolean) => void
  dragCreate: boolean
  onDragCreateChange: (value: boolean) => void
  displayScheduleHint: boolean
  onDisplayScheduleHintChange: (value: boolean) => void
  barLabel: "inside" | "outside" | "auto"
  onBarLabelChange: (value: "inside" | "outside" | "auto") => void
  timelineLines: "vertical" | "both" | "none"
  onTimelineLinesChange: (value: "vertical" | "both" | "none") => void
  interactions: GanttInteractions
  onInteractionsChange: (value: GanttInteractions) => void
  localeId: string
  onLocaleChange: (value: string) => void
  timeZoneId: string
  onTimeZoneChange: (value: string) => void
  onReset: () => void
}

function SettingsMenu({
  rowCheckboxes,
  onRowCheckboxesChange,
  summaryBars,
  onSummaryBarsChange,
  zoomControl,
  onZoomControlChange,
  offscreenIndicators,
  onOffscreenIndicatorsChange,
  infiniteScroll,
  onInfiniteScrollChange,
  nowIndicator,
  onNowIndicatorChange,
  offDays,
  onOffDaysChange,
  dragCreate,
  onDragCreateChange,
  displayScheduleHint,
  onDisplayScheduleHintChange,
  barLabel,
  onBarLabelChange,
  timelineLines,
  onTimelineLinesChange,
  interactions,
  onInteractionsChange,
  localeId,
  onLocaleChange,
  timeZoneId,
  onTimeZoneChange,
  onReset,
}: SettingsMenuProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm">
            <IconSettings className="size-4" aria-hidden="true" />
            Settings
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80 p-0">
        {/* Tabs keep every group one screen tall - no menu scrolling */}
        <Tabs defaultValue="display">
          <div className="border-b p-2">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="display">Display</TabsTrigger>
              <TabsTrigger value="behavior">Behavior</TabsTrigger>
              <TabsTrigger value="style">Style</TabsTrigger>
              <TabsTrigger value="region">Region</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="display" className="space-y-0.5 p-3">
            <SettingSwitch
              id="gantt1-row-checkboxes"
              label="Row checkboxes"
              checked={rowCheckboxes}
              onCheckedChange={onRowCheckboxesChange}
            />
            <SettingSwitch
              id="gantt1-summary-bars"
              label="Summary bars"
              checked={summaryBars}
              onCheckedChange={onSummaryBarsChange}
            />
            <SettingSwitch
              id="gantt1-zoom-control"
              label="Zoom control"
              checked={zoomControl}
              onCheckedChange={onZoomControlChange}
            />
            <SettingSwitch
              id="gantt1-offscreen-chips"
              label="Off-screen chips"
              checked={offscreenIndicators}
              onCheckedChange={onOffscreenIndicatorsChange}
            />
            <SettingSwitch
              id="gantt1-infinite-scroll"
              label="Infinite scroll"
              checked={infiniteScroll}
              onCheckedChange={onInfiniteScrollChange}
            />
            <SettingSwitch
              id="gantt1-now-indicator"
              label="Now indicator"
              checked={nowIndicator}
              onCheckedChange={onNowIndicatorChange}
            />
            <SettingSwitch
              id="gantt1-off-days"
              label="Mark off days"
              checked={offDays}
              onCheckedChange={onOffDaysChange}
            />
          </TabsContent>
          <TabsContent value="behavior" className="space-y-0.5 p-3">
            <SettingSwitch
              id="gantt1-drag"
              label="Drag to move"
              checked={interactions.drag}
              onCheckedChange={(checked) =>
                onInteractionsChange({ ...interactions, drag: checked })
              }
            />
            <SettingSwitch
              id="gantt1-resize"
              label="Resize"
              checked={interactions.resize}
              onCheckedChange={(checked) =>
                onInteractionsChange({ ...interactions, resize: checked })
              }
            />
            <SettingSwitch
              id="gantt1-select-slot"
              label="Select slot"
              checked={interactions.selectSlot}
              onCheckedChange={(checked) =>
                onInteractionsChange({ ...interactions, selectSlot: checked })
              }
            />
            <SettingSwitch
              id="gantt1-drag-create"
              label="Drag to create"
              checked={dragCreate}
              onCheckedChange={onDragCreateChange}
            />
            <SettingSwitch
              id="gantt1-schedule-hint"
              label="Schedule hint"
              checked={displayScheduleHint}
              onCheckedChange={onDisplayScheduleHintChange}
            />
          </TabsContent>
          <TabsContent value="style" className="space-y-4 p-3">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-muted-foreground">
                Bar label
              </div>
              <RadioGroup
                value={barLabel}
                onValueChange={(value) =>
                  onBarLabelChange(value as "inside" | "outside" | "auto")
                }
              >
                <SettingRadio
                  id="gantt1-label-inside"
                  value="inside"
                  label="Inside"
                />
                <SettingRadio
                  id="gantt1-label-outside"
                  value="outside"
                  label="Outside"
                />
                <SettingRadio
                  id="gantt1-label-auto"
                  value="auto"
                  label="Auto"
                />
              </RadioGroup>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-muted-foreground">
                Grid lines
              </div>
              <RadioGroup
                value={timelineLines}
                onValueChange={(value) =>
                  onTimelineLinesChange(value as "vertical" | "both" | "none")
                }
              >
                <SettingRadio
                  id="gantt1-lines-vertical"
                  value="vertical"
                  label="Vertical"
                />
                <SettingRadio
                  id="gantt1-lines-both"
                  value="both"
                  label="Both"
                />
                <SettingRadio
                  id="gantt1-lines-none"
                  value="none"
                  label="None"
                />
              </RadioGroup>
            </div>
          </TabsContent>
          <TabsContent value="region" className="space-y-2 p-3">
            <SettingSelect
              id="gantt1-language"
              label="Language"
              value={localeId}
              options={LOCALES.map((entry) => ({
                value: entry.id,
                label: entry.label,
              }))}
              onValueChange={onLocaleChange}
            />
            <SettingSelect
              id="gantt1-timezone"
              label="Time zone"
              value={timeZoneId}
              options={TIME_ZONES.map((entry) => ({
                value: entry.id,
                label: entry.label,
              }))}
              onValueChange={onTimeZoneChange}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Language switches the date-fns locale, the scale names, and the
              week start. Time zone re-anchors every bar. Arabic also flips the
              chart to right-to-left.
            </p>
          </TabsContent>
        </Tabs>
        <div className="border-t p-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={onReset}
          >
            <IconRefresh className="size-3.5" aria-hidden="true" />
            Reset to defaults
          </Button>
        </div>
      </PopoverContent>
    </Popover>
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
  const { resources, events } = useMemo(
    () => buildTree(data, spec.groupBy, { jobIds: spec.jobIds, before }),
    [data, spec.groupBy, spec.jobIds, before]
  )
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
  const [rowCheckboxes, setRowCheckboxes] = useState(
    SETTINGS_DEFAULTS.rowCheckboxes
  )
  const [summaryBars, setSummaryBars] = useState(SETTINGS_DEFAULTS.summaryBars)
  const [zoomControl, setZoomControl] = useState(SETTINGS_DEFAULTS.zoomControl)
  const [offscreenIndicators, setOffscreenIndicators] = useState(
    SETTINGS_DEFAULTS.offscreenIndicators
  )
  const [infiniteScroll, setInfiniteScroll] = useState(
    SETTINGS_DEFAULTS.infiniteScroll
  )
  const [nowIndicator, setNowIndicator] = useState(
    SETTINGS_DEFAULTS.nowIndicator
  )
  const [offDays, setOffDays] = useState(SETTINGS_DEFAULTS.offDays)
  const [dragCreate, setDragCreate] = useState(SETTINGS_DEFAULTS.dragCreate)
  const [displayScheduleHint, setDisplayScheduleHint] = useState(
    SETTINGS_DEFAULTS.displayScheduleHint
  )
  const [barLabel, setBarLabel] = useState<"inside" | "outside" | "auto">(
    SETTINGS_DEFAULTS.barLabel
  )
  const [timelineLines, setTimelineLines] = useState<
    "vertical" | "both" | "none"
  >(SETTINGS_DEFAULTS.timelineLines)
  const [interactions, setInteractions] = useState<GanttInteractions>(
    SETTINGS_DEFAULTS.interactions
  )
  const [localeId, setLocaleId] = useState(SETTINGS_DEFAULTS.localeId)
  const [timeZoneId, setTimeZoneId] = useState(SETTINGS_DEFAULTS.timeZoneId)

  const activeLocale =
    LOCALES.find((entry) => entry.id === localeId) ?? LOCALES[0]
  const activeTimeZone =
    TIME_ZONES.find((entry) => entry.id === timeZoneId) ?? TIME_ZONES[0]

  const resetSettings = () => {
    setRowCheckboxes(SETTINGS_DEFAULTS.rowCheckboxes)
    setSummaryBars(SETTINGS_DEFAULTS.summaryBars)
    setZoomControl(SETTINGS_DEFAULTS.zoomControl)
    setOffscreenIndicators(SETTINGS_DEFAULTS.offscreenIndicators)
    setInfiniteScroll(SETTINGS_DEFAULTS.infiniteScroll)
    setNowIndicator(SETTINGS_DEFAULTS.nowIndicator)
    setOffDays(SETTINGS_DEFAULTS.offDays)
    setDragCreate(SETTINGS_DEFAULTS.dragCreate)
    setDisplayScheduleHint(SETTINGS_DEFAULTS.displayScheduleHint)
    setBarLabel(SETTINGS_DEFAULTS.barLabel)
    setTimelineLines(SETTINGS_DEFAULTS.timelineLines)
    setInteractions(SETTINGS_DEFAULTS.interactions)
    setLocaleId(SETTINGS_DEFAULTS.localeId)
    setTimeZoneId(SETTINGS_DEFAULTS.timeZoneId)
  }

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
      className="w-full overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
      style={compact ? { height: chatHeight } : undefined}
      dir={activeLocale.dir}
    >
      <div>
        <div>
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
                <Button
                  variant="outline"
                  size="xs"
                  className="bg-card"
                  aria-expanded={!allCollapsed}
                  onClick={() => setCollapsed(allCollapsed ? [] : groupIds)}
                >
                  {allCollapsed ? (
                    <IconFoldDown data-icon="inline-start" aria-hidden="true" />
                  ) : (
                    <IconFoldUp data-icon="inline-start" aria-hidden="true" />
                  )}
                  {allCollapsed ? "Expand all" : "Collapse all"}
                </Button>
              ) : undefined
            }
            collapsedGroups={collapsed}
            onCollapsedGroupsChange={setCollapsed}
            onEventUpdate={onEventUpdate}
            canDropEvent={canDropEvent}
            onEventClick={(occ) =>
              send(`Tell me about job ${data.ops[String(occ.event.id)]?.jobId}`)
            }
            apiRef={apiRef}
            locale={activeLocale.locale}
            i18n={activeLocale.i18n}
            timeZone={activeTimeZone.value}
            treePanel={{ width: compact ? 168 : 240 }}
            rowCheckboxes={rowCheckboxes}
            summaryBars={summaryBars}
            zoomControl={zoomControl}
            offscreenIndicators={offscreenIndicators}
            infiniteScroll={infiniteScroll}
            nowIndicator={nowIndicator}
            offDays={offDays}
            dragCreate={dragCreate}
            displayScheduleHint={displayScheduleHint}
            barLabel={barLabel}
            timelineLines={timelineLines}
            interactions={
              readOnly
                ? { drag: false, resize: false, selectSlot: false }
                : interactions
            }
            onInteractionsChange={setInteractions}
            canSelectSlot={canSelectSlot}
            onSelectSlot={handleSelectSlot}
            className={
              compact
                ? "h-full w-full"
                : // Fills the screen below the app bar and the widget header.
                  "h-[calc(100dvh-11rem)] min-h-[420px] w-full"
            }
          >
            {/* one bordered header row, same look as the plain GanttNav:
                the row owns the border and end padding so the toolbar never
                sits glued to the edge */}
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
              <div className="flex flex-wrap items-center gap-2 border-b pe-3">
                <GanttNav className="min-w-0 flex-1 border-b-0" />
                <GanttToolbar>
                  <SettingsMenu
                    rowCheckboxes={rowCheckboxes}
                    onRowCheckboxesChange={setRowCheckboxes}
                    summaryBars={summaryBars}
                    onSummaryBarsChange={setSummaryBars}
                    zoomControl={zoomControl}
                    onZoomControlChange={setZoomControl}
                    offscreenIndicators={offscreenIndicators}
                    onOffscreenIndicatorsChange={setOffscreenIndicators}
                    infiniteScroll={infiniteScroll}
                    onInfiniteScrollChange={setInfiniteScroll}
                    nowIndicator={nowIndicator}
                    onNowIndicatorChange={setNowIndicator}
                    offDays={offDays}
                    onOffDaysChange={setOffDays}
                    dragCreate={dragCreate}
                    onDragCreateChange={setDragCreate}
                    displayScheduleHint={displayScheduleHint}
                    onDisplayScheduleHintChange={setDisplayScheduleHint}
                    barLabel={barLabel}
                    onBarLabelChange={setBarLabel}
                    timelineLines={timelineLines}
                    onTimelineLinesChange={setTimelineLines}
                    interactions={interactions}
                    onInteractionsChange={setInteractions}
                    localeId={localeId}
                    onLocaleChange={setLocaleId}
                    timeZoneId={timeZoneId}
                    onTimeZoneChange={setTimeZoneId}
                    onReset={resetSettings}
                  />
                </GanttToolbar>
              </div>
            )}
            <GanttView />
          </Gantt>
        </div>
      </div>
    </div>
  )
}
