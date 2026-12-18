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
  bare = false,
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
  /** No surface: the header sits on the canvas above its own cards (board bento). */
  bare?: boolean
  /**
   * Pin the header to the top of the scrolling pane while the widget scrolls
   * under it. The pinned header is exactly 60px tall (h-15), so a control strip
   * inside the widget can stick directly beneath it.
   */
  stickyHead?: boolean
  className?: string
  children: React.ReactNode
}) {
  const raised = place === "board" && !bare
  return (
    <section
      className={cn(
        "@container min-w-0",
        bare
          ? ""
          : raised
            ? "rounded-[22px] bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:shadow-none"
            : "rounded-2xl bg-background p-4 dark:bg-background/50",
        className
      )}
    >
      <header
        className={cn(
          "flex items-center gap-3",
          stickyHead && !bare
            ? // The section's top padding moves inside the header, so the pinned
              // header carries its own breathing room and covers what scrolls under it.
              cn(
                "sticky top-0 z-30",
                raised
                  ? // Pinned, the card scrolling underneath would fill the rounded corners:
                    // paint the canvas and draw the card's rounded top on it.
                    "-mx-5 -mt-5 h-15 bg-background px-5 pt-5 pb-4 before:absolute before:inset-0 before:rounded-t-[22px] before:bg-card before:content-[''] [&>*]:relative"
                  : "-mx-4 -mt-4 h-13 rounded-t-2xl bg-background px-4 pt-4 pb-3"
              )
            : bare
              ? "mb-3 px-1"
              : raised
                ? "mb-4"
                : "mb-3"
        )}
      >
        {/* Two-tone header: the title in ink, its range in a quieter tone (Ron). */}
        <h3
          className={cn(
            "min-w-0 flex-1 truncate font-heading leading-5 tracking-tight",
            raised || bare ? "text-base" : "text-sm"
          )}
        >
          <span className="font-medium">{title}</span>
          {subtitle && (
            <span className="text-muted-foreground"> · {subtitle}</span>
          )}
        </h3>
        {meta && (
          <span className="hidden shrink-0 text-xs text-muted-foreground/80 @[420px]:inline">
            {meta}
          </span>
        )}
        {menu && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-my-1 -mr-1.5 text-muted-foreground"
                  aria-label="Widget menu"
                >
                  <IconDots />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-52">
              {menu}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      {children}
    </section>
  )
}
