"use client"

import { IconCheck, IconBolt } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * A suggested action (spec §12.6): primary (filled, ⚡) for the main action,
 * ghost for Dismiss, outline otherwise. Stacked buttons add their effect as a second line.
 */
export function ActionButton({
  label,
  primary,
  effect,
  used,
  stacked,
  quiet,
  disabledReason,
  onClick,
  className,
}: {
  label: string
  primary?: boolean
  effect?: string
  used?: boolean
  stacked?: boolean
  /** A soft pill for list rows: secondary fill, smaller, no lightning. */
  quiet?: boolean
  disabledReason?: string
  onClick: () => void
  className?: string
}) {
  const isDismiss = label === "Dismiss" || label === "Reject"
  const variant = used
    ? "outline"
    : quiet
      ? "secondary"
      : primary
        ? "default"
        : isDismiss
          ? "ghost"
          : "outline"
  const showEffect = stacked && effect && primary
  const btn = (
    <Button
      variant={variant}
      size={quiet ? "sm" : "default"}
      disabled={used || !!disabledReason}
      onClick={onClick}
      className={cn(
        showEffect &&
          "h-auto max-w-full flex-col items-start gap-0 rounded-lg px-3 py-1.5 text-left whitespace-normal",
        !showEffect && "max-w-full",
        className
      )}
    >
      <span className="flex items-center gap-1.5">
        {used ? (
          <IconCheck data-icon="inline-start" />
        ) : primary && !quiet ? (
          <IconBolt data-icon="inline-start" />
        ) : null}
        <span className="truncate">{used ? "Done" : label}</span>
      </span>
      {showEffect && !used && (
        <span className="text-xs font-normal opacity-80">{effect}</span>
      )}
    </Button>
  )
  const tip = used
    ? `Done: ${effect ?? label}`
    : (disabledReason ?? (!showEffect ? effect : undefined))
  if (!tip) return btn
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span className="inline-flex max-w-full">{btn}</span>}
      />
      <TooltipContent>{tip}</TooltipContent>
    </Tooltip>
  )
}
