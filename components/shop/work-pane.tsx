"use client"

import {
  BrainIcon,
  HistoryIcon,
  LayoutGridIcon,
  PlusIcon,
  RadioIcon,
} from "lucide-react"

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
      activationMode="manual"
      className="flex min-h-0 flex-1 flex-col gap-0"
    >
      <div className="flex items-center gap-2 border-b bg-card px-3 py-2">
        <TabsList className="h-10 rounded-[10px]">
          <TabsTrigger value="board" className="px-2.5">
            <LayoutGridIcon className="size-3.5" />
            Board
          </TabsTrigger>
          <TabsTrigger value="needs" className="px-2.5">
            <RadioIcon className="size-3.5 text-bad" />
            Needs you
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
            <HistoryIcon className="size-3.5" />
            Activity
          </TabsTrigger>
          <TabsTrigger value="context" className="px-2.5">
            <BrainIcon className="size-3.5" />
            Context
          </TabsTrigger>
        </TabsList>
        <div className="flex-1" />
        {tab === "board" && (
          <Button variant="ghost" onClick={() => setPaletteOpen(true)}>
            <PlusIcon data-icon="inline-start" />
            Add view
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
    <div className="grid grid-cols-1 gap-3 p-3 min-[1280px]:grid-cols-2">
      {tiles.map((t) => (
        <div
          key={t.id}
          className={cn(
            "min-w-0",
            t.width === "full" && "min-[1280px]:col-span-2"
          )}
        >
          <Widget spec={t.spec} place="board" tile={t} />
        </div>
      ))}
    </div>
  )
}
