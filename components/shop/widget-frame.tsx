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
          bare ? "mb-3 px-1" : raised ? "mb-4" : "mb-3"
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
