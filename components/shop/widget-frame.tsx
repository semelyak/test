"use client"

import { IconDots } from "@tabler/icons-react"
import type * as React from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

/** Where a widget is drawn: it looks the same everywhere, but allows different things (spec §6). */
export type Place = "board" | "chat" | "card"

export function WidgetFrame({
  title,
  subtitle,
  menu,
  meta,
  place = "board",
  stickyHead = false,
  className,
  children,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  menu?: React.ReactNode
  /** Small, quiet status beside the menu, e.g. "Updated just now". */
  meta?: React.ReactNode
  place?: Place
  /**
   * Pin the header to the top of the scrolling pane while the widget scrolls
   * under it. The pinned header is exactly 4rem tall (h-16), so a control
   * strip inside the widget can stick directly beneath it.
   */
  stickyHead?: boolean
  className?: string
  children: React.ReactNode
}) {
  const raised = place === "board"
  return (
    <section
      className={cn(
        "@container min-w-0",
        // One surface: no card fill anywhere. The board and the chat thread draw
        // the hairlines between blocks, so the frame itself stays bare.
        className
      )}
    >
      <header
        className={cn(
          "flex items-center gap-1",
          stickyHead
            ? // The section's top padding moves inside the header, so the pinned
              // header carries its own breathing room and covers what scrolls under it.
              cn(
                "sticky top-0 z-30 h-16",
                // Pinned, the card scrolling underneath would fill the rounded corners.
                // So the header paints the canvas and draws its own rounded card top on it.
                raised
                  ? "-mx-5 -mt-5 bg-background px-5 pt-5 before:absolute before:inset-0 before:rounded-t-2xl before:bg-card before:content-[''] [&>*]:relative"
                  : "-mx-4 -mt-4 rounded-t-xl bg-background px-4 pt-4"
              )
            : raised
              ? "mb-4"
              : "mb-3"
        )}
      >
        {/* Two-tone header: the title in ink, its range in a quieter tone on the same line. */}
        <h3
          className={cn(
            "min-w-0 truncate font-heading leading-5 tracking-tight",
            // With no rules between blocks, the title carries the structure: a step up in size.
            raised ? "text-[17px]" : "text-sm"
          )}
        >
          <span className="font-medium">{title}</span>
          {subtitle && (
            <span className="text-muted-foreground"> · {subtitle}</span>
          )}
        </h3>
        {menu && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  // Right after the title: the block's options belong to its name.
                  className="-my-1 text-muted-foreground"
                  aria-label="Widget menu"
                >
                  <IconDots />
                </Button>
              }
            />
            <DropdownMenuContent align="start" className="w-56">
              {menu}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <span className="flex-1" />
        {meta && (
          <span className="mt-0.5 hidden shrink-0 text-xs text-muted-foreground/80 @[420px]:inline">
            {meta}
          </span>
        )}
      </header>
      {children}
    </section>
  )
}
