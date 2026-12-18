"use client"

import { IconCalendarEvent, IconChevronDown } from "@tabler/icons-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { fmtDay, TODAY } from "@/lib/dates"
import type { ISODate } from "@/lib/dates"
import { cn } from "@/lib/utils"

/** "2026-12-18" → local Date at midnight (no UTC shift). */
export function isoToDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** Local Date → "2026-12-18". */
export function dateToIso(date: Date) {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}` as ISODate
}

/** Shared calendar defaults: weeks start Monday, "today" is the shop's today. */
export const calendarDefaults = {
  weekStartsOn: 1 as const,
  today: isoToDate(TODAY),
  className: "p-1",
}

/** A field-styled trigger that opens a calendar in a popover. */
export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  className,
}: {
  value: string
  onChange: (iso: ISODate) => void
  placeholder?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = value ? isoToDate(value) : undefined
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start font-normal",
              !value && "text-muted-foreground",
              className
            )}
          >
            <IconCalendarEvent data-icon="inline-start" />
            <span className="tabular">{value ? fmtDay(value) : placeholder}</span>
            <IconChevronDown
              data-icon="inline-end"
              className="ml-auto text-muted-foreground"
            />
          </Button>
        }
      />
      <PopoverContent align="start" className="w-auto p-2">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? calendarDefaults.today}
          onSelect={(d) => {
            if (!d) return
            onChange(dateToIso(d))
            setOpen(false)
          }}
          {...calendarDefaults}
        />
      </PopoverContent>
    </Popover>
  )
}
