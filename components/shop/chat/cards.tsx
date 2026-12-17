"use client"

import { IconCalendarCheck, IconCalendarX, IconBolt } from "@tabler/icons-react"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { fmtDay } from "@/lib/dates"
import { personName, wcName } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { FitResult } from "@/lib/types"
import { cn } from "@/lib/utils"

const STATUS_LABEL = {
  pending: "not applied yet",
  applied: "applied",
  refused: "refused",
  simulated: "simulated",
} as const

export function PlanCard({ planId }: { planId: string }) {
  const plan = useShop((s) => s.plans[planId])
  const [all, setAll] = useState(false)
  if (!plan) return null
  const lines = all ? plan.lines : plan.lines.slice(0, 6)
  return (
    <div
      className={cn(
        "rounded-[14px] border-2 bg-card p-3",
        plan.status === "pending" && "border-primary/50",
        plan.status === "applied" && "border-ok/50",
        plan.status === "refused" && "border-bad/50",
        plan.status === "simulated" &&
          "border-dashed border-muted-foreground/50"
      )}
    >
      <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        <IconBolt className="size-3.5" />
        Plan
        <span className="flex-1" />
        <Badge variant={plan.status === "pending" ? "default" : "secondary"}>
          {STATUS_LABEL[plan.status]}
        </Badge>
      </div>
      <p className="mb-1 font-semibold">{plan.title}</p>
      <ul className="list-disc pl-5 text-sm leading-[22px]">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {plan.lines.length > 6 && (
        <Button
          variant="link"
          size="xs"
          className="px-0"
          onClick={() => setAll((v) => !v)}
        >
          {all ? "Fewer" : `All ${plan.lines.length} changes`}
        </Button>
      )}
    </div>
  )
}

export function FitCard({ fit }: { fit: FitResult }) {
  const data = useShop((s) => s.data)
  const Icon = fit.feasible ? IconCalendarCheck : IconCalendarX
  return (
    <div
      className={cn(
        "flex gap-3 rounded-[14px] border-2 p-3 text-sm",
        fit.feasible ? "border-ok/50 bg-ok/5" : "border-bad/50 bg-bad/5"
      )}
    >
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
