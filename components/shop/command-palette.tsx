"use client"

import { useEffect } from "react"
import { toast } from "sonner"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useShop } from "@/lib/store"
import type { ShopCard, WidgetSpec } from "@/lib/types"
import { EXAMPLES } from "./chat/chat-pane"

const ADD: [string, WidgetSpec | null][] = [
  ["KPIs this week", { type: "kpis", range: "thisWeek" }],
  [
    "Load by work centre · this week",
    {
      type: "load",
      groupBy: "workCentre",
      range: "thisWeek",
      show: "free",
      showIdle: false,
    },
  ],
  [
    "Load by person · this week",
    {
      type: "load",
      groupBy: "person",
      range: "thisWeek",
      show: "free",
      showIdle: false,
    },
  ],
  [
    "Gantt by job · 2 weeks",
    { type: "gantt", groupBy: "job", range: "twoWeeks" },
  ],
  [
    "Gantt by work centre · next week",
    { type: "gantt", groupBy: "workCentre", range: "nextWeek" },
  ],
  ["Who's working on what", { type: "people", show: "now" }],
  ["Staff by station · this week", null],
  ["Jobs at risk", { type: "jobs", show: "atRisk" }],
  ["Jobs board", null],
  ["Unscheduled operations", { type: "jobs", show: "unscheduled" }],
  ["Needs you (critical)", { type: "attention", severity: "critical" }],
]

const EVENTS: [string, ShopCard][] = [
  [
    "Feed: ETA change",
    {
      id: "",
      type: "lateMaterial",
      severity: "critical",
      title: "Job 81144: Filler rod holds Tig Weld past its due date",
      detail:
        "Filler rod lets Tig Weld start Thu, 17 Dec at the earliest, so Job 81144 finishes Thu, 17 Dec; it is due Wed, 16 Dec.",
      time: "just now",
      actions: [
        {
          label: "Move Tig Weld to Mon, 14 Dec",
          primary: true,
          changes: [{ kind: "move", opId: "81144-1", to: "2026-12-14" }],
          effect: "1 change(s) · no job slips",
        },
        {
          label: "Put Tig Weld on hold",
          changes: [{ kind: "hold", opId: "81144-1" }],
        },
        { label: "Dismiss", dismiss: true },
      ],
      widget: {
        type: "gantt",
        groupBy: "job",
        range: "twoWeeks",
        jobIds: ["81144"],
      },
    },
  ],
  [
    "Missed clock-off",
    {
      id: "",
      type: "missedClockOff",
      severity: "warning",
      title: "Ben Carter didn't clock off yesterday",
      detail:
        "Still clocked on to Mig Weld for Job 81132 since 6:58 am. Usual finish is 4:00 pm.",
      time: "just now",
      actions: [
        {
          label: "Clock off at 4:00 pm",
          primary: true,
          simulated: "Clocked Ben Carter off at 4:00 pm",
        },
        {
          label: "Ask Ben Carter by SMS",
          simulated: "Asked Ben Carter by SMS (simulated)",
        },
      ],
    },
  ],
  [
    "Quality issue from QA checklist",
    {
      id: "",
      type: "quality",
      severity: "critical",
      title: "Quality issue on Job 81155 B: bend angle out of tolerance",
      detail: "Raised by QA checklist.",
      time: "just now",
      actions: [
        {
          label: "Put the operation on hold",
          primary: true,
          changes: [
            { kind: "hold", opId: "81155 B-1", reason: "Quality check" },
          ],
        },
        { label: "Add a job note", pending: "Job notes come in Phase 2." },
      ],
      widget: {
        type: "gantt",
        groupBy: "job",
        range: "twoWeeks",
        jobIds: ["81155 B"],
      },
    },
  ],
]

export function CommandPalette() {
  const open = useShop((s) => s.paletteOpen)
  const adding = useShop((s) => s.paletteMode === "add")
  const { setPaletteOpen, send, addTile, recheckErp } = useShop.getState()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setPaletteOpen(!useShop.getState().paletteOpen)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [setPaletteOpen])

  const run = (fn: () => void) => {
    setPaletteOpen(false)
    fn()
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(o) => setPaletteOpen(o)}
      title={adding ? "Add a block" : "Command menu"}
      className="sm:max-w-lg"
    >
      <Command>
        <CommandInput
          placeholder={
            adding
              ? "Add a block to the board…"
              : "Ask, add a view, or raise an event…"
          }
        />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>Press Enter in the chat to ask anything.</CommandEmpty>
          {!adding && (
            <>
              <CommandGroup heading="Ask">
                {EXAMPLES.map((q) => (
                  <CommandItem key={q} onSelect={() => run(() => send(q))}>
                    {q}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
            </>
          )}
          {!adding && (
            <>
              <CommandGroup heading="Actions">
                <CommandItem onSelect={() => run(recheckErp)}>
                  Re-check ERP
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
            </>
          )}
          <CommandGroup heading="Add to board">
            {ADD.map(([label, spec]) => (
              <CommandItem
                key={label}
                onSelect={() =>
                  run(() =>
                    spec
                      ? addTile(spec)
                      : toast(`${label} comes in a later phase.`)
                  )
                }
              >
                {label}
              </CommandItem>
            ))}
          </CommandGroup>
          {!adding && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Simulate an event (demo)">
                {EVENTS.map(([label, card]) => (
                  <CommandItem
                    key={label}
                    onSelect={() =>
                      run(() =>
                        useShop.setState((s) => ({
                          cards: [
                            { ...card, id: `${card.type}-${Date.now()}` },
                            ...s.cards,
                          ],
                          tab: "needs",
                        }))
                      )
                    }
                  >
                    {label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
