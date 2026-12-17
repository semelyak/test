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
  footer,
  className,
  children,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  menu?: React.ReactNode
  footer?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <section className="@container min-w-0 rounded-[14px] border bg-card p-3 shadow-xs">
        <header className="mb-2 flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-heading text-sm leading-5 font-semibold">
              {title}
            </h3>
            {subtitle && (
              <p className="truncate text-xs leading-4 text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
          {menu && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-mt-1 -mr-1"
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
      {footer && <p className="px-1 text-xs text-muted-foreground">{footer}</p>}
    </div>
  )
}
