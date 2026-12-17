"use client"

import { IconArrowBackUp, IconCheck, IconX } from "@tabler/icons-react"
import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"
import type { Line, MovePreview } from "@/lib/move"
import { cn } from "@/lib/utils"

export type PreviewState = MovePreview & {
  status: "open" | "done" | "undone"
  logId?: string
  /** What the person did, for the "Board changes" chat. */
  action: string
}

const toneClass = (t?: Line["tone"]) =>
  t === "ok"
    ? "text-ok"
    : t === "warn"
      ? "text-warning"
      : t === "bad"
        ? "font-medium text-bad"
        : t === "muted"
          ? "text-muted-foreground"
          : "text-foreground"

/**
 * The inline preview after a drop (brief §8.3): what moves, why, the finish line,
 * side effects; Apply / Cancel. Nothing is written before Apply.
 */
export function GanttPreview({
  preview,
  onApply,
  onCancel,
  onUndo,
  floating = false,
  origin = "top",
}: {
  preview: PreviewState
  onApply: () => void
  onCancel: () => void
  onUndo: () => void
  /** Float next to the dropped bar instead of sitting under the Gantt. */
  floating?: boolean
  /** Which edge faces the bar; the card grows out of it. */
  origin?: "top" | "bottom"
}) {
  const apply = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // Focus moves to Apply so the keyboard path is Enter to confirm, Escape to cancel.
    if (preview.status === "open") (apply.current ?? undefined)?.focus()
  }, [preview.status, preview.title])

  return (
    <div
      role="region"
      aria-label={`Preview: ${preview.title}`}
      aria-live="polite"
      onKeyDown={(e) => {
        if (e.key === "Escape" && preview.status === "open") onCancel()
      }}
      className={cn(
        "animate-in p-3.5 fade-in",
        floating
          ? cn(
              "rounded-2xl bg-popover text-popover-foreground shadow-[0_16px_40px_-12px_rgb(0_0_0/0.22),0_2px_6px_rgb(0_0_0/0.06)] ring-1 ring-foreground/[0.06] duration-150 ease-out zoom-in-[0.97]",
              origin === "top" ? "origin-top-left" : "origin-bottom-left"
            )
          : "rounded-xl bg-foreground/[0.04] duration-200 slide-in-from-top-1 dark:bg-foreground/[0.06]"
      )}
    >
      <p className="font-heading text-sm font-medium tracking-tight">
        {preview.title}
      </p>

      {preview.refused ? (
        <p className="mt-1.5 text-sm text-bad">{preview.refused}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1 text-[13px] leading-5">
          {preview.moves.map((l, i) => (
            <li key={`m${i}`} className={cn("tabular", toneClass(l.tone))}>
              {l.text}
            </li>
          ))}
          {preview.why.map((l, i) => (
            <li key={`w${i}`} className="text-muted-foreground">
              {l.text}
            </li>
          ))}
          {preview.effects.map((l, i) => (
            <li key={`e${i}`} className={toneClass(l.tone)}>
              {l.text}
            </li>
          ))}
          {preview.finish && (
            <li
              className={cn("mt-1 font-medium", toneClass(preview.finish.tone))}
            >
              {preview.finish.text}
            </li>
          )}
        </ul>
      )}

      <div className="mt-3 flex items-center gap-2">
        {preview.status === "open" && (
          <>
            {!preview.refused && (
              <Button ref={apply} size="sm" onClick={onApply}>
                Apply
              </Button>
            )}
            <Button
              ref={preview.refused ? apply : undefined}
              size="sm"
              variant="ghost"
              onClick={onCancel}
            >
              Cancel
            </Button>
          </>
        )}
        {preview.status === "done" && (
          <>
            <span className="flex items-center gap-1 text-[13px] text-ok">
              <IconCheck className="size-4" aria-hidden /> Done
            </span>
            <Button size="sm" variant="ghost" onClick={onUndo}>
              <IconArrowBackUp data-icon="inline-start" />
              Undo
            </Button>
            <span className="flex-1" />
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Close"
              onClick={onCancel}
            >
              <IconX />
            </Button>
          </>
        )}
        {preview.status === "undone" && (
          <>
            <span className="text-[13px] text-muted-foreground">Undone</span>
            <span className="flex-1" />
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Close"
              onClick={onCancel}
            >
              <IconX />
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
