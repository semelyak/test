"use client"

import {
  IconBrain,
  IconHistory,
  IconLayoutGrid,
  IconPlus,
  IconBroadcast,
} from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useShop, type Tab } from "@/lib/store"
import { cn } from "@/lib/utils"
import { ActivityTab, ContextTab } from "./activity-context"
import { NeedsYou } from "./needs-you"
import { Widget } from "./widget"

export function WorkPane() {
  const tab = useShop((s) => s.tab)
  const setTab = useShop((s) => s.setTab)
  const openCount = useShop((s) => s.cards.filter((c) => !c.handled).length)
  const setPaletteOpen = useShop((s) => s.setPaletteOpen)

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as Tab)}
      className="flex min-h-0 flex-1 flex-col gap-0"
    >
      <div className="@container/tabbar flex items-center gap-2 px-4 pt-1 pb-2">
        <TabsList className="h-9 min-w-0 bg-foreground/[0.04] dark:bg-muted/60">
          <TabsTrigger value="board" className="px-2.5">
            <IconLayoutGrid className="size-3.5" />
            <span className="@max-[470px]/tabbar:sr-only @max-[470px]/tabbar:in-data-active:not-sr-only">
              Board
            </span>
          </TabsTrigger>
          <TabsTrigger value="needs" className="px-2.5">
            <IconBroadcast className="size-3.5 text-bad" />
            <span className="@max-[470px]/tabbar:sr-only @max-[470px]/tabbar:in-data-active:not-sr-only">
              Needs you
            </span>
            {openCount > 0 && (
              <Badge
                variant="secondary"
                className="h-4 bg-transparent px-1 tabular"
              >
                {openCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="activity" className="px-2.5">
            <IconHistory className="size-3.5" />
            <span className="@max-[470px]/tabbar:sr-only @max-[470px]/tabbar:in-data-active:not-sr-only">
              Activity
            </span>
          </TabsTrigger>
          <TabsTrigger value="context" className="px-2.5">
            <IconBrain className="size-3.5" />
            <span className="@max-[470px]/tabbar:sr-only @max-[470px]/tabbar:in-data-active:not-sr-only">
              Context
            </span>
          </TabsTrigger>
        </TabsList>
        <div className="flex-1" />
        {tab === "board" && (
          <Button
            variant="ghost"
            onClick={() => setPaletteOpen(true)}
            className="shrink-0 @max-[560px]/tabbar:w-8 @max-[560px]/tabbar:px-0"
          >
            <IconPlus data-icon="inline-start" />
            <span className="@max-[560px]/tabbar:sr-only">Add view</span>
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <TabsContent value="board" className="m-0">
          <Board />
        </TabsContent>
        <TabsContent value="needs" className="m-0">
          <NeedsYou />
        </TabsContent>
        <TabsContent value="activity" className="m-0">
          <ActivityTab />
        </TabsContent>
        <TabsContent value="context" className="m-0">
          <ContextTab />
        </TabsContent>
      </div>
    </Tabs>
  )
}

function Board() {
  const tiles = useShop((s) => s.tiles)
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
      <div className="grid grid-cols-1 gap-4 px-4 pt-1 pb-6 @[900px]/board:grid-cols-2">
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
      </div>
    </div>
  )
}
