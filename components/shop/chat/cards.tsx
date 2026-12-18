"use client"

import {
  IconBolt,
  IconCalendarCheck,
  IconCalendarEvent,
  IconCalendarX,
  IconCheck,
  IconX,
} from "@tabler/icons-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { fmtDay } from "@/lib/dates"
import { personName, wcName } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { FitResult } from "@/lib/types"
import { cn } from "@/lib/utils"

const STATUS_LABEL = {
  pending: "Not applied yet",
  applied: "Applied",
  refused: "Refused",
  simulated: "Simulated",
  cancelled: "Cancelled",
} as const

export function PlanCard({ planId }: { planId: string }) {
  const plan = useShop((s) => s.plans[planId])
  const [all, setAll] = useState(false)
  if (!plan) return null
  const [head, ...changes] = plan.lines
  const lines = all ? changes : changes.slice(0, 6)
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        <IconBolt className="size-3.5" aria-hidden />
        Plan
        <span className="flex-1" />
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn(
              "size-1.5 rounded-full",
              plan.status === "pending" && "bg-warning",
              plan.status === "applied" && "bg-ok",
              plan.status === "refused" && "bg-bad",
              (plan.status === "simulated" || plan.status === "cancelled") &&
                "bg-muted-foreground"
            )}
          />
          <span className={cn(plan.status === "applied" && "text-ok")}>
            {STATUS_LABEL[plan.status]}
          </span>
        </span>
      </div>
      <p className="font-heading text-[15px] leading-5 font-medium tracking-tight text-pretty">
        {plan.title}
      </p>
      {/* Skip the subtitle when the title already says it. */}
      {head && !plan.title.startsWith(head) && (
        <p className="mt-1 text-[13px] text-muted-foreground">{head}</p>
      )}
      {/* One line per change: what moves (underlined, it's a thing you can look up), then where. */}
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {lines.map((l) => {
          const [what, change] = l.split(": ")
          return (
            <li key={l} className="flex items-start gap-2.5">
              <IconCalendarEvent
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <span className="min-w-0 text-pretty">
                {change ? (
                  <>
                    <span className="underline decoration-foreground/30 underline-offset-[3px]">
                      {what}
                    </span>{" "}
                    <span className="text-muted-foreground">·</span> {change}
                  </>
                ) : (
                  what
                )}
              </span>
            </li>
          )
        })}
      </ul>
      {changes.length > 6 && (
        <Button
          variant="link"
          size="xs"
          className="px-0"
          onClick={() => setAll((v) => !v)}
        >
          {all ? "Fewer" : `All ${changes.length} changes`}
        </Button>
      )}
    </div>
  )
}

/**
 * The yes/no moment for a plan: what it will do, then Cancel and Apply side by side.
 * Once answered it settles into a one-line record of the choice.
 */
export function PlanConfirm({
  planId,
  onApply,
  onCancel,
}: {
  planId: string
  onApply: () => void
  onCancel?: () => void
}) {
  const plan = useShop((s) => s.plans[planId])
  if (!plan) return null
  if (plan.status !== "pending") {
    const applied = plan.status === "applied"
    const Icon = applied ? IconCheck : IconX
    return (
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Icon
          aria-hidden
          className={cn(
            "size-4",
            applied ? "text-ok" : "text-muted-foreground"
          )}
        />
        {applied
          ? "Applied"
          : plan.status === "cancelled"
            ? "Cancelled · nothing changed"
            : STATUS_LABEL[plan.status]}
      </p>
    )
  }
  const n = plan.changes.length
  // "5 change(s) · no job slips" → heading "Apply 5 changes?", detail "No job slips".
  const rest = plan.effect.replace(/^\d+ change\(s\)\s*(·\s*)?/, "")
  const detail = rest && rest.charAt(0).toUpperCase() + rest.slice(1)
  return (
    <div role="group" aria-label="Confirm plan" className="flex flex-col gap-3">
      <p className="text-sm text-pretty">
        <span className="font-medium">
          {n ? `Apply ${n} change${n === 1 ? "" : "s"}?` : "Apply this plan?"}
        </span>
        {detail && <span className="text-muted-foreground"> {detail}.</span>}
      </p>
      {/* The decision gets the full width: two equal buttons, the safe one first. */}
      <div
        className={cn("grid gap-2", onCancel ? "grid-cols-2" : "grid-cols-1")}
      >
        {onCancel && (
          <Button
            variant="outline"
            onClick={onCancel}
            className="active:scale-[0.97]"
          >
            <IconX data-icon="inline-start" />
            Not now
          </Button>
        )}
        <Button onClick={onApply} className="active:scale-[0.97]">
          <IconCheck data-icon="inline-start" />
          Apply
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Need another option? Just ask.
      </p>
    </div>
  )
}

export function FitCard({ fit }: { fit: FitResult }) {
  const data = useShop((s) => s.data)
  const Icon = fit.feasible ? IconCalendarCheck : IconCalendarX
  return (
    <div className="flex gap-3 text-sm">
      <Icon
        className={cn("size-5 shrink-0", fit.feasible ? "text-ok" : "text-bad")}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium">
          {fit.name} · {fit.hours} h · due {fmtDay(fit.due)}
        </p>
        {fit.start && fit.finish ? (
          <p>
            Starts <b>{fmtDay(fit.start)}</b>, finishes{" "}
            <b>{fmtDay(fit.finish)}</b> ·{" "}
            {fit.feasible ? `${fit.spare} working day(s) to spare` : "too late"}
          </p>
        ) : (
          <p>{fit.reason}</p>
        )}
        <p className="text-xs text-muted-foreground">{fit.basis}</p>
        <ul className="text-xs text-muted-foreground">
          {fit.placements
            .filter((p) => p.personId)
            .map((p, i) => (
              <li key={i}>
                {wcName(data, p.station)} · {personName(data, p.personId)} ·{" "}
                {fmtDay(p.day)} · {p.hours} h
              </li>
            ))}
        </ul>
      </div>
    </div>
  )
}
