"use client"

import {
  IconBrain,
  IconHistory,
  IconLayoutGrid,
  IconPlus,
  IconBroadcast,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
    "flex-none px-3.5 data-active:bg-card data-active:shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:data-active:bg-muted"
  const icon = "hidden size-4 @max-[860px]/top:block"
  const label =
    "@max-[860px]/top:sr-only @max-[860px]/top:in-data-active:not-sr-only"
  return (
    <TabsList className="h-9 min-w-0 shrink gap-1 bg-transparent p-0 dark:bg-transparent">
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
    <div className="min-h-0 flex-1 overflow-y-auto">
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
      <div className="grid grid-cols-1 gap-6 px-4 pt-1 pb-8 @[900px]/board:grid-cols-2">
        {tiles.map((t) => (
          <div
            key={t.id}
            className={cn(
              "min-w-0",
              t.width === "full" && "@[900px]/board:col-span-2"
            )}
          >
            <Widget spec={t.spec} place="board" tile={t} />
          </div>
        ))}
        {/* Adding a view is occasional: a quiet line after the widgets, not top-bar chrome. */}
        <Button
          variant="ghost"
          onClick={() => setPaletteOpen(true)}
          className="justify-self-start text-muted-foreground @[900px]/board:col-span-2"
        >
          <IconPlus data-icon="inline-start" />
          Add view
        </Button>
      </div>
    </div>
  )
}
