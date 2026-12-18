"use client"

import {
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconPin,
  IconTrash,
} from "@tabler/icons-react"
import type * as React from "react"

import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { fmtRange, RANGE_LABEL, type RangeKey } from "@/lib/dates"
import { applyChanges, loadRows, viewDays } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { BoardTile, GroupBy, WidgetSpec } from "@/lib/types"
import { WidgetFrame, type Place } from "./widget-frame"
import { GanttViewMenu, ReuiGantt } from "@/components/shop/widgets/gantt-reui"
import { KpiTiles } from "./widgets/kpis"
import { LoadGrid } from "./widgets/load-grid"
import { Attention, JobsList, People } from "./widgets/small"

const GROUP_LABEL: Record<GroupBy, string> = {
  job: "job",
  workCentre: "work centre",
  person: "person",
}
const JOBS_LABEL = {
  dueThisWeek: "due this week",
  dueNextWeek: "due next week",
  atRisk: "will miss date",
  unscheduled: "unscheduled",
  open: "all open",
} as const

export function widgetTitle(spec: WidgetSpec): {
  title: string
  subtitle: string
} {
  const range = (r: RangeKey, w?: { from: string; to: string }) =>
    w ? fmtRange(w.from, w.to) : RANGE_LABEL[r]
  switch (spec.type) {
    case "kpis":
      return { title: "Shop", subtitle: RANGE_LABEL[spec.range] }
    case "load":
      return {
        title: spec.title ?? `Load by ${GROUP_LABEL[spec.groupBy]}`,
        subtitle:
          range(spec.range, spec.window) +
          (spec.show === "percent" ? " · % booked" : ""),
      }
    case "gantt":
      return {
        title: spec.title ?? `Gantt by ${GROUP_LABEL[spec.groupBy]}`,
        // The toolbar shows the exact dates, so no range subtitle that would go stale.
        subtitle: "",
      }
    case "attention":
      return {
        title: "Needs you",
        subtitle:
          spec.severity === "critical" ? "critical only" : "all open cards",
      }
    case "people":
      return { title: "Who's working", subtitle: spec.show }
    case "jobs":
      return { title: "Jobs", subtitle: JOBS_LABEL[spec.show] }
  }
}

export function Widget({
  spec,
  place,
  tile,
  overlayPlanId,
}: {
  spec: WidgetSpec
  place: Place
  tile?: BoardTile
  overlayPlanId?: string
}) {
  const base = useShop((s) => s.data)
  // A chat can preview its pending plan on the board's Gantt.
  const boardPreview = useShop((s) =>
    place === "board" && spec.type === "gantt" && s.previewPlanId
      ? s.plans[s.previewPlanId]
      : undefined
  )
  const overlay = useShop((s) =>
    overlayPlanId ? s.plans[overlayPlanId] : undefined
  )
  const plan = overlay ?? boardPreview
  const { updateTile, removeTile, toggleTileWidth, addTile } =
    useShop.getState()
  // A plan preview draws the data as it would be after the change.
  const data =
    plan && plan.status === "pending"
      ? applyChanges(base, plan.changes).data
      : base

  const set = (patch: Partial<WidgetSpec>) => {
    if (tile) updateTile(tile.id, { ...spec, ...patch } as WidgetSpec)
  }
  const { title, subtitle } = widgetTitle(spec)

  let body: React.ReactNode
  switch (spec.type) {
    case "kpis":
      body = <KpiTiles data={data} spec={spec} place={place} />
      break
    case "load":
      body = <LoadGrid data={data} spec={spec} place={place} />
      break
    case "gantt":
      // Board, chat and cards all draw ReUI's Gantt with our data. A plan preview
      // shows the data after the plan, with each moved step's current place ghosted.
      body = (
        <ReuiGantt
          key={`${spec.range}|${spec.window?.from ?? ""}|${spec.window?.to ?? ""}`}
          data={data}
          spec={spec}
          place={place}
          readOnly={
            place === "card" ||
            !!overlayPlanId ||
            boardPreview?.status === "pending"
          }
          before={plan && plan.status === "pending" ? base : undefined}
          onCollapse={
            tile
              ? (groupBy, ids) =>
                  set({ collapsed: { ...spec.collapsed, [groupBy]: ids } })
              : undefined
          }
        />
      )
      break
    case "attention":
      body = <Attention spec={spec} />
      break
    case "people":
      body = <People data={data} spec={spec} />
      break
    case "jobs":
      body = <JobsList data={data} spec={spec} />
      break
    default:
      body = <p className="text-sm text-muted-foreground">Unsupported widget</p>
  }

  const settings =
    place === "board" ? <Settings spec={spec} set={set} data={data} /> : null
  const menu =
    place === "card" ? undefined : (
      <>
        {settings}
        {place === "board" && tile && (
          <>
            {settings && <DropdownMenuSeparator />}
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => toggleTileWidth(tile.id)}>
                {tile.width === "full" ? (
                  <IconArrowsMinimize />
                ) : (
                  <IconArrowsMaximize />
                )}
                {tile.width === "full" ? "Half width" : "Full width"}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => removeTile(tile.id)}
              >
                <IconTrash />
                Remove from board
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
        {place === "chat" && (
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={!!overlayPlanId}
              onClick={() => {
                // A pinned widget keeps its settings but not a one-off window or title.
                const rest = { ...spec } as Record<string, unknown>
                delete rest.window
                delete rest.rowIds
                delete rest.title
                addTile(rest as WidgetSpec)
              }}
            >
              <IconPin />
              Pin to board
            </DropdownMenuItem>
          </DropdownMenuGroup>
        )}
      </>
    )

  return (
    <WidgetFrame
      title={title}
      subtitle={subtitle}
      menu={menu}
      place={place}
      meta={
        boardPreview?.status === "pending" ? (
          <button
            type="button"
            onClick={() => useShop.getState().setPreviewPlan(null)}
            className="flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:bg-warning/25"
          >
            <span aria-hidden className="size-1.5 rounded-full bg-warning" />
            Previewing a plan · Stop
          </button>
        ) : undefined
      }
    >
      {body}
    </WidgetFrame>
  )
}

function Radio<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: [T, string][]
  onChange: (v: T) => void
}) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={value}
        onValueChange={(v: string) => onChange(v as T)}
      >
        {options.map(([v, l]) => (
          <DropdownMenuRadioItem key={v} value={v}>
            {l}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuGroup>
  )
}

const RANGES: [RangeKey, string][] = [
  ["today", "Today"],
  ["thisWeek", "This week"],
  ["nextWeek", "Next week"],
  ["twoWeeks", "Two weeks"],
  ["threeWeeks", "Three weeks"],
]
const GROUPS: [GroupBy, string][] = [
  ["workCentre", "Work centre"],
  ["person", "Person"],
  ["job", "Job"],
]

function Settings({
  spec,
  set,
  data,
}: {
  spec: WidgetSpec
  set: (p: Partial<WidgetSpec>) => void
  data: ReturnType<typeof useShop.getState>["data"]
}) {
  switch (spec.type) {
    case "kpis":
      return (
        <Radio
          label="Range"
          value={spec.range}
          options={[
            ["thisWeek", "This week"],
            ["nextWeek", "Next week"],
          ]}
          onChange={(range) => set({ range })}
        />
      )
    case "load": {
      const idle = loadRows(
        data,
        spec.groupBy,
        viewDays(data, spec.range)
      ).filter((r) => r.idle).length
      return (
        <>
          <Radio
            label="Group by"
            value={spec.groupBy}
            options={GROUPS}
            onChange={(groupBy) => set({ groupBy })}
          />
          <DropdownMenuSeparator />
          <Radio
            label="Range"
            value={spec.range}
            options={RANGES}
            onChange={(range) => set({ range })}
          />
          <DropdownMenuSeparator />
          <Radio
            label="Show"
            value={spec.show}
            options={[
              ["free", "Hours free or over"],
              ["percent", "% booked"],
            ]}
            onChange={(show) => set({ show })}
          />
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={spec.showIdle}
            onCheckedChange={(showIdle: boolean) => set({ showIdle })}
          >
            Show {idle} idle
          </DropdownMenuCheckboxItem>
        </>
      )
    }
    case "gantt":
      return (
        <>
          <Radio
            label="Group by"
            value={spec.groupBy}
            options={[
              ["job", "Job"],
              ["workCentre", "Work centre"],
              ["person", "Person"],
            ]}
            onChange={(groupBy) => set({ groupBy })}
          />
          {/* No Range here: the Gantt's own toolbar picks the period and scale. */}
          <DropdownMenuSeparator />
          <GanttViewMenu value={spec.view} onChange={(view) => set({ view })} />
        </>
      )
    case "attention":
      return (
        <Radio
          label="Severity"
          value={spec.severity}
          options={[
            ["all", "All"],
            ["critical", "Critical only"],
          ]}
          onChange={(severity) => set({ severity })}
        />
      )
    case "people":
      return (
        <Radio
          label="Show"
          value={spec.show}
          options={[
            ["now", "Now"],
            ["today", "Today"],
          ]}
          onChange={(show) => set({ show })}
        />
      )
    case "jobs":
      return (
        <Radio
          label="Show"
          value={spec.show}
          options={Object.entries(JOBS_LABEL).map(([k, v]) => [
            k as keyof typeof JOBS_LABEL,
            v[0].toUpperCase() + v.slice(1),
          ])}
          onChange={(show) => set({ show })}
        />
      )
  }
}
