"use client"

import { IconAlertTriangle } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { addDays, fmtDay, fmtDayNc, rangeBounds, TODAY } from "@/lib/dates"
import { isScheduled, jobAtRisk, opsOfJob, opStart, wcName } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { ShopData, WidgetSpec } from "@/lib/types"
import { cn } from "@/lib/utils"
import { CardRow } from "../needs-you"

/* ───────────── Attention: open Needs-you cards, compact ───────────── */

export function Attention({
  spec,
}: {
  spec: Extract<WidgetSpec, { type: "attention" }>
}) {
  const cards = useShop((s) => s.cards).filter(
    (c) => !c.handled && (spec.severity === "all" || c.severity === "critical")
  )
  if (!cards.length)
    return (
      <p className="py-4 text-center text-sm text-muted-foreground">
        Nothing needs you right now.
      </p>
    )
  return (
    <div className="-mx-1 divide-y divide-foreground/[0.06] overflow-hidden rounded-xl bg-background dark:bg-background/40">
      {cards.map((c) => (
        <CardRow key={c.id} card={c} compact />
      ))}
    </div>
  )
}

/* ───────────── People: who is working ───────────── */

export function People({
  data,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "people" }>
}) {
  const send = useShop((s) => s.send)
  return (
    <ul className="flex flex-col">
      {data.people.map((p) => {
        const ops = Object.values(data.ops).filter(
          (o) => o.personId === p.id && o.bookings.some((b) => b.day === TODAY)
        )
        const booked = ops.reduce(
          (s, o) => s + (o.bookings.find((b) => b.day === TODAY)?.hours ?? 0),
          0
        )
        const status = ops.some((o) => o.state === "in_progress")
          ? "working"
          : ops.length
            ? "assigned"
            : "free"
        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => send(`What is ${p.name.split(" ")[0]} doing?`)}
              className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-foreground/[0.04]"
            >
              <span
                className={cn(
                  "size-2 rounded-full",
                  status === "working"
                    ? "animate-pulse bg-ok"
                    : status === "assigned"
                      ? "bg-warning"
                      : "bg-muted-foreground/40"
                )}
              >
                <span className="sr-only">{status}</span>
              </span>
              <span className="font-medium">{p.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                {ops.length
                  ? ops.map((o) => `${o.name} · Job ${o.jobId}`).join(", ")
                  : "free"}
              </span>
              <span className="text-xs text-muted-foreground tabular">
                {booked}/{p.capacity} h
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/* ───────────── Jobs list ───────────── */

export function JobsList({
  data,
  spec,
}: {
  data: ShopData
  spec: Extract<WidgetSpec, { type: "jobs" }>
}) {
  const send = useShop((s) => s.send)
  const [tw0, tw1] = rangeBounds("thisWeek")
  const [nw0, nw1] = rangeBounds("nextWeek")
  const jobs = Object.values(data.jobs)
    .filter((j) => {
      const ops = opsOfJob(data, j.id)
      switch (spec.show) {
        case "dueThisWeek":
          return j.due >= tw0 && j.due <= tw1
        case "dueNextWeek":
          return j.due >= nw0 && j.due <= nw1
        case "atRisk":
          return jobAtRisk(data, j)
        case "unscheduled":
          return ops.some((o) => !isScheduled(o) && o.state !== "done")
        default:
          return true
      }
    })
    .sort((a, b) => (a.due < b.due ? -1 : 1))
  if (!jobs.length)
    return (
      <p className="py-4 text-center text-sm text-muted-foreground">No jobs.</p>
    )
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-muted-foreground">
          <th className="py-1 font-medium">Job</th>
          <th className="py-1 font-medium">Due</th>
          <th className="py-1 font-medium">Progress</th>
          <th className="hidden py-1 font-medium @[640px]:table-cell">Next</th>
        </tr>
      </thead>
      <tbody>
        {jobs.map((j) => {
          const ops = opsOfJob(data, j.id)
          const done = ops.filter((o) => o.state === "done").length
          const late = jobAtRisk(data, j)
          const next = ops
            .filter((o) => o.state !== "done")
            .sort((a, b) =>
              (opStart(a) ?? "9") < (opStart(b) ?? "9") ? -1 : 1
            )[0]
          return (
            <tr
              key={j.id}
              onClick={() => send(`Tell me about job ${j.id}`)}
              className="cursor-pointer border-t align-top hover:bg-foreground/[0.04]"
            >
              <td className="py-1">
                <span className="font-medium">{j.id}</span>
                {j.priority === "urgent" && (
                  <Badge variant="destructive" className="ml-1.5 h-5 px-1">
                    Urgent
                  </Badge>
                )}
                <span className="block text-xs text-muted-foreground">
                  {j.customer}
                </span>
              </td>
              <td className={cn("py-1 whitespace-nowrap", late && "text-bad")}>
                {late && (
                  <IconAlertTriangle
                    className="mr-1 inline size-3"
                    aria-hidden
                  />
                )}
                {fmtDay(j.due)}
              </td>
              <td className="py-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-foreground/[0.08]">
                  <div
                    className={cn("h-full", late ? "bg-bad" : "bg-ok")}
                    style={{
                      width: `${(done / Math.max(1, ops.length)) * 100}%`,
                    }}
                  />
                </div>
              </td>
              <td className="hidden py-1 @[640px]:table-cell">
                {next ? (
                  <>
                    {wcName(data, next.station)}{" "}
                    {opStart(next) ? `· ${fmtDayNc(opStart(next)!)}` : ""}
                    {!isScheduled(next) && (
                      <Badge variant="outline" className="ml-1.5">
                        unscheduled
                      </Badge>
                    )}
                  </>
                ) : (
                  "done"
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export { addDays }
