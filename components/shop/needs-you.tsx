"use client"

import {
  IconAlertTriangle,
  IconChevronDown,
  IconCircleCheck,
  IconClock,
  IconInfoCircle,
} from "@tabler/icons-react"
import { useEffect, useRef } from "react"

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

/**
 * One inbox row. Collapsed it is a quiet line (icon, title, a soft action pill);
 * opened it shows the detail, the effect and the strong primary button.
 */
export function CardRow({
  card,
  compact,
}: {
  card: ShopCard
  compact?: boolean
}) {
  const cardAction = useShop((s) => s.cardAction)
  const highlight = useShop((s) => s.highlightCardId === card.id)
  const open = useShop((s) => !!s.expanded[card.id]) && !compact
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
        "transition-[background-color,box-shadow] duration-300",
        open && "bg-foreground/[0.025]",
        highlight && "ring-2 ring-foreground/20 ring-inset"
      )}
    >
      <div className="flex min-h-14 items-center gap-3 py-2.5 pr-2 pl-4">
        <button
          type="button"
          onClick={() => !compact && toggleExpanded(card.id)}
          aria-expanded={compact ? undefined : open}
          aria-label={
            compact
              ? undefined
              : `${open ? "Show less" : "Show more"}: ${card.title}`
          }
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          {handled ? (
            <IconCircleCheck
              className="size-4 shrink-0 text-ok"
              aria-label="Resolved"
            />
          ) : (
            SEV_ICON[card.severity]
          )}
          <span className="min-w-0 flex-1">
            {/* The title may take two lines; the time sits under it, so the right
                edge is just the action and every row lines up. */}
            <span
              className={cn(
                "line-clamp-2 text-sm text-pretty",
                handled
                  ? "text-muted-foreground"
                  : "font-medium text-foreground"
              )}
            >
              {card.title}
            </span>
            <span
              className={cn(
                "mt-0.5 block truncate text-xs tabular",
                handled ? "text-ok" : "text-muted-foreground"
              )}
            >
              {handled ? `${card.handled!.what} · ${card.time}` : card.time}
            </span>
          </span>
        </button>
        {!handled && head && !open && (
          <ActionButton
            label={head.label}
            primary={head.primary}
            effect={head.effect}
            disabledReason={head.disabledReason}
            quiet
            onClick={() => cardAction(card.id, headIdx)}
            // A supporting pill, not a headline: smaller and regular weight.
            className="h-7 max-w-[38cqw] shrink px-3 text-[13px] font-normal"
          />
        )}
        {!compact && (
          <IconChevronDown
            aria-hidden
            onClick={() => toggleExpanded(card.id)}
            className={cn(
              "size-4 shrink-0 cursor-pointer text-muted-foreground transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        )}
      </div>

      {open && (
        <div className="flex flex-col gap-3 pr-4 pb-4 pl-11">
          <p className="max-w-[65ch] text-sm text-muted-foreground">
            {card.detail}
          </p>
          {card.nothingCanSave && !handled && (
            <div className="flex items-start gap-2 rounded-xl bg-bad/[0.07] px-3 py-2.5 text-sm text-bad">
              <IconAlertTriangle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden
              />
              {card.nothingCanSave}
            </div>
          )}
          {card.widget && <Widget spec={card.widget} place="card" />}
          {!handled && (head || others.length > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              {head && (
                <ActionButton
                  label={head.label}
                  primary={head.primary}
                  effect={head.effect}
                  disabledReason={head.disabledReason}
                  stacked
                  onClick={() => cardAction(card.id, headIdx)}
                />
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

function Group({
  label,
  count,
  children,
}: {
  label: string
  count: number
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-baseline gap-2 font-heading text-[17px] font-medium tracking-tight">
        {label}
        <span className="text-xs font-normal text-muted-foreground tabular">
          {count}
        </span>
      </h3>
      {/* Same frame as the board's data blocks. */}
      <div className="divide-y divide-foreground/[0.07] overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        {children}
      </div>
    </section>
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

  return (
    <div className="@container flex flex-col gap-10 pt-7 pb-6">
      {!open.length && (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Nothing needs you right now.
        </p>
      )}
      {groups.map((g) => {
        const list = open.filter((c) => c.severity === g.key)
        if (!list.length) return null
        return (
          <Group key={g.key} label={g.label} count={list.length}>
            {list.map((c) => (
              <CardRow key={c.id} card={c} />
            ))}
          </Group>
        )
      })}
      {handled.length > 0 && (
        <div className="opacity-80">
          <Group label="Recently handled" count={handled.length}>
            {handled.map((c) => (
              <CardRow key={c.id} card={c} />
            ))}
          </Group>
        </div>
      )}
    </div>
  )
}
