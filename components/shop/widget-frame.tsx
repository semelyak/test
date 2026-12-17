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
  className,
  children,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  menu?: React.ReactNode
  /** Small, quiet status beside the menu, e.g. "Updated just now". */
  meta?: React.ReactNode
  place?: Place
  className?: string
  children: React.ReactNode
}) {
  const raised = place === "board"
  return (
    <section
      className={cn(
        "@container min-w-0",
        raised
          ? "rounded-2xl bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:shadow-none"
          : "rounded-xl bg-background p-4",
        className
      )}
    >
      <header
        className={cn("flex items-start gap-3", raised ? "mb-4" : "mb-3")}
      >
        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "truncate font-heading leading-5 font-medium tracking-tight",
              raised ? "text-[15px]" : "text-sm"
            )}
          >
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>
        {meta && (
          <span className="mt-0.5 hidden shrink-0 text-xs text-muted-foreground/80 @[420px]:inline">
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
                  className="-mt-1 -mr-1.5 text-muted-foreground"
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
