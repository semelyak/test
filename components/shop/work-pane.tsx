"use client"

import {
  IconBrain,
  IconHistory,
  IconLayoutGrid,
  IconPlus,
  IconBroadcast,
} from "@tabler/icons-react"

import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useShop } from "@/lib/store"
import { cn } from "@/lib/utils"
import { ActivityTab, ContextTab } from "./activity-context"
import { NeedsYou } from "./needs-you"
import { Widget } from "./widget"

/** The tab list. It lives in the app's single top bar, next to the brand. */
export function WorkTabs() {
  const openCount = useShop((s) => s.cards.filter((c) => !c.handled).length)
  // Plain text tabs on the canvas: no track, no icons. Icons return only when the
  // bar is too narrow for labels, so the tabs stay recognisable.
  const trigger =
    "flex-none px-3.5 data-active:bg-foreground/[0.06] data-active:shadow-none"
  const icon = "hidden size-4 @max-[640px]/top:block"
  const label =
    "@max-[640px]/top:sr-only @max-[640px]/top:in-data-active:not-sr-only"
  return (
    <TabsList className="h-9 min-w-0 shrink [scrollbar-width:none] justify-start gap-1 overflow-x-auto bg-transparent p-0 dark:bg-transparent">
      <TabsTrigger value="board" className={trigger}>
        <IconLayoutGrid className={icon} />
        <span className={label}>Board</span>
      </TabsTrigger>
      <TabsTrigger value="needs" className={trigger}>
        <IconBroadcast className={icon} />
        <span className={label}>Needs you</span>
        {openCount > 0 && (
          <span className="text-xs font-medium text-bad tabular">
            {openCount}
          </span>
        )}
      </TabsTrigger>
      <TabsTrigger value="activity" className={trigger}>
        <IconHistory className={icon} />
        <span className={label}>Activity</span>
      </TabsTrigger>
      <TabsTrigger value="context" className={trigger}>
        <IconBrain className={icon} />
        <span className={label}>Context</span>
      </TabsTrigger>
    </TabsList>
  )
}

/** The work area: only the tab panels; the tab list sits in the top bar. */
export function WorkPane() {
  return (
    // No padding on the scroller itself: sticky headers pin to its padding edge, and
    // anything in that strip would show above them. The breathing room lives in the panels.
    // Generous side margins: the page reads as a document, not a dashboard edge-to-edge.
    <div className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-8 lg:px-16 2xl:px-24">
      <TabsContent value="board" className="m-0 pt-3">
        <Board />
      </TabsContent>
      <TabsContent value="needs" className="m-0 pt-3">
        <NeedsYou />
      </TabsContent>
      <TabsContent value="activity" className="m-0 pt-3">
        <ActivityTab />
      </TabsContent>
      <TabsContent value="context" className="m-0 pt-3">
        <ContextTab />
      </TabsContent>
    </div>
  )
}

function Board() {
  const tiles = useShop((s) => s.tiles)
  const setPaletteOpen = useShop((s) => s.setPaletteOpen)
  if (!tiles.length) {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        Board is empty. Say &quot;add a widget for staff by station&quot;, pin
        from the chat, or press ⌘K.
      </p>
    )
  }
  return (
    <div className="@container/board">
      <div className="grid grid-cols-1 gap-x-12 pb-8 @[900px]/board:grid-cols-2">
        {tiles.map((t) => (
          <div
            key={t.id}
            // No cards and no rules: blocks are set apart by space alone.
            className={cn(
              "min-w-0 pt-10 pb-2 first:pt-7",
              t.width === "full" && "@[900px]/board:col-span-2"
            )}
          >
            <Widget spec={t.spec} place="board" tile={t} />
          </div>
        ))}
      </div>
      {/* Floating, so adding a block is always one click away however far you scroll.
          It rides the bottom of the work pane and stays clear of the content's end. */}
      {/* Bottom left, in the page's wide side margin: never over content. Same
          height and baseline as the Ask bar (48px, 20px up), so the two line up.
          Only the plus shows; the label slides out on hover or keyboard focus. */}
      <div className="pointer-events-none fixed bottom-5 left-2 z-40 hidden lg:flex 2xl:left-6">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={() => setPaletteOpen(true, "add")}
                aria-label="Add a block to the board"
                className="group/add pointer-events-auto flex h-12 items-center rounded-full bg-foreground p-1.5 text-sm font-medium text-background shadow-[0_10px_30px_-8px_rgb(0_0_0/0.45),0_2px_6px_-2px_rgb(0_0_0/0.2)] transition-transform duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none active:scale-[0.97] motion-reduce:transition-none"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background/15 transition-transform duration-200 ease-out group-hover/add:rotate-90 motion-reduce:transition-none">
                  <IconPlus className="size-4" aria-hidden />
                </span>
                {/* The label grows out of the circle: width and fade on a strong ease-out,
                    a touch slower in than out so it never feels like it snaps shut. */}
                <span
                  aria-hidden
                  className="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/add:grid-cols-[1fr] group-hover/add:opacity-100 group-hover/add:duration-300 group-focus-visible/add:grid-cols-[1fr] group-focus-visible/add:opacity-100 motion-reduce:transition-none"
                >
                  <span className="overflow-hidden whitespace-nowrap">
                    <span className="block ps-2.5 pe-2.5">Add block</span>
                  </span>
                </span>
              </button>
            }
          />
          <TooltipContent side="top">
            Add a Gantt, load grid, KPIs or job list to the board
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}
