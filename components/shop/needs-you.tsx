"use client"

import {
  IconCircleCheck,
  IconChevronDown,
  IconClock,
  IconInfoCircle,
  IconAlertTriangle,
} from "@tabler/icons-react"
import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"
import { useShop } from "@/lib/store"
import type { ShopCard } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ActionButton } from "./action-button"
import { Widget } from "./widget"

const SEV_ICON = {
  critical: (
    <IconAlertTriangle
      className="size-4 shrink-0 text-bad"
      aria-label="Critical"
    />
  ),
  warning: (
    <IconClock className="size-4 shrink-0 text-warning" aria-label="Warning" />
  ),
  info: (
    <IconInfoCircle
      className="size-4 shrink-0 text-muted-foreground"
      aria-label="For information"
    />
  ),
}

export function CardRow({
  card,
  compact,
}: {
  card: ShopCard
  compact?: boolean
}) {
  const cardAction = useShop((s) => s.cardAction)
  const highlight = useShop((s) => s.highlightCardId === card.id)
  const open = useShop((s) => !!s.expanded[card.id])
  const toggleExpanded = useShop((s) => s.toggleExpanded)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (highlight)
      ref.current?.scrollIntoView({ block: "center", behavior: "smooth" })
  }, [highlight])

  const handled = !!card.handled
  const primaryIdx = card.actions.findIndex((a) => a.primary)
  const headIdx =
    primaryIdx >= 0 ? primaryIdx : card.actions.findIndex((a) => !a.dismiss)
  const head = headIdx >= 0 ? card.actions[headIdx] : undefined
  const limit = card.nothingCanSave ? Infinity : primaryIdx >= 0 ? 2 : 3
  const others = card.actions.filter((_, i) => i !== headIdx).slice(0, limit)

  return (
    <div
      ref={ref}
      className={cn(
        "animate-in rounded-[10px] border bg-card shadow-xs transition-shadow duration-300 fade-in slide-in-from-top-1",
        handled && "opacity-70",
        highlight && "ring-2 ring-primary"
      )}
    >
      <div className="flex min-h-8 items-center gap-2 py-1.5 pr-1.5 pl-3">
        {handled ? (
          <IconCircleCheck
            className="size-4 shrink-0 text-ok"
            aria-label="Resolved"
          />
        ) : (
          SEV_ICON[card.severity]
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{card.title}</p>
          {handled && (
            <p className="truncate text-xs text-ok">✓ {card.handled!.what}</p>
          )}
        </div>
        {!handled && head && (
          <ActionButton
            label={head.label}
            primary={head.primary}
            effect={head.effect}
            disabledReason={head.disabledReason}
            onClick={() => cardAction(card.id, headIdx)}
            className="max-w-[45cqw] shrink"
          />
        )}
        {!compact && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={open ? "Show less" : "Show more"}
            aria-expanded={open}
            onClick={() => toggleExpanded(card.id)}
          >
            <IconChevronDown
              className={cn("transition-transform", open && "rotate-180")}
            />
          </Button>
        )}
      </div>

      {open && !compact && (
        <div className="flex flex-col gap-2 pr-3 pb-3 pl-9">
          <p className="text-sm text-muted-foreground">
            {card.detail} <span className="text-xs">· {card.time}</span>
          </p>
          {card.nothingCanSave && !handled && (
            <div className="rounded-[10px] bg-bad/10 px-3 py-2 text-sm text-bad">
              {card.nothingCanSave}
            </div>
          )}
          {head?.effect && !handled && (
            <p className="text-xs text-muted-foreground">{head.effect}</p>
          )}
          {card.widget && <Widget spec={card.widget} place="card" />}
          {!handled && others.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {card.nothingCanSave && (
                <p className="w-full text-xs font-medium text-muted-foreground">
                  Or plan around it
                </p>
              )}
              {others.map((a) => (
                <ActionButton
                  key={a.label}
                  label={a.label}
                  effect={a.effect}
                  disabledReason={a.disabledReason}
                  onClick={() => cardAction(card.id, card.actions.indexOf(a))}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function NeedsYou() {
  const cards = useShop((s) => s.cards)
  const open = cards.filter((c) => !c.handled)
  const handled = cards.filter((c) => c.handled).slice(0, 8)
  const groups = [
    { key: "critical", label: "Critical" },
    { key: "warning", label: "Warnings" },
    { key: "info", label: "For information" },
  ] as const

  if (!open.length && !handled.length) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        Nothing needs you right now.
      </p>
    )
  }
  return (
    <div className="@container flex flex-col gap-3 p-3">
      {!open.length && (
        <p className="py-4 text-center text-sm text-muted-foreground">
          Nothing needs you right now.
        </p>
      )}
      {groups.map((g) => {
        const list = open.filter((c) => c.severity === g.key)
        if (!list.length) return null
        return (
          <section key={g.key} className="flex flex-col gap-1.5">
            <h3 className="text-xs font-semibold text-muted-foreground">
              {g.label} · {list.length}
            </h3>
            {list.map((c) => (
              <CardRow key={c.id} card={c} />
            ))}
          </section>
        )
      })}
      {handled.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-muted-foreground">
            Recently handled · {handled.length}
          </h3>
          {handled.map((c) => (
            <CardRow key={c.id} card={c} />
          ))}
        </section>
      )}
    </div>
  )
}
