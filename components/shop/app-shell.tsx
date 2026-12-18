"use client"

import { IconRefresh, IconSearch, IconSparkles } from "@tabler/icons-react"

import { useDefaultLayout } from "react-resizable-panels"

import { Button } from "@/components/ui/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { Toaster } from "@/components/ui/sonner"
import { Tabs } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useMediaQuery } from "@/hooks/use-media-query"
import { TODAY } from "@/lib/dates"
import { ERP_NAME } from "@/lib/seed"
import { useShop, type Tab } from "@/lib/store"
import { ChatPane } from "./chat/chat-pane"
import { CommandPalette } from "./command-palette"
import { ThemeSwitcher } from "./theme-switcher"
import { WorkPane, WorkTabs } from "./work-pane"

/** Chat width limits: wide enough for its header and cards, never crowding out the work pane. */
const CHAT_MIN_PX = 360
const CHAT_MAX = "65%"
const WORK_MIN_PX = 420

/** The chat floats as one white sheet on the canvas: separation by value, not borders. */
const CHAT_SHEET =
  "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[22px] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.10)] dark:shadow-none"

export function AppShell() {
  const wide = useMediaQuery("(min-width: 1024px)")
  const tab = useShop((s) => s.tab)
  const setTab = useShop((s) => s.setTab)
  const layout = useDefaultLayout({
    id: "shop-assistant-split",
    storage: typeof window === "undefined" ? undefined : localStorage,
  })

  return (
    <TooltipProvider delay={200}>
      {/* One Tabs root for the whole app: the list sits in the top bar, the
          panels in the work pane, and they stay linked for assistive tech. */}
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as Tab)}
        className="flex h-dvh flex-col gap-0 overflow-hidden"
      >
        <Header />
        {wide ? (
          <ResizablePanelGroup
            orientation="horizontal"
            className="min-h-0 flex-1"
            defaultLayout={layout.defaultLayout}
            onLayoutChanged={layout.onLayoutChanged}
          >
            <ResizablePanel
              id="work"
              minSize={WORK_MIN_PX}
              className="flex min-w-0 flex-col"
            >
              <section
                className="flex min-h-0 min-w-0 flex-1 flex-col"
                aria-label="Work"
              >
                <WorkPane />
              </section>
            </ResizablePanel>
            <ResizableHandle
              aria-label="Resize chat"
              className="w-2 bg-transparent transition-colors after:w-2 hover:bg-foreground/5 data-[separator=active]:bg-foreground/10"
            />
            <ResizablePanel
              id="chat"
              defaultSize="47%"
              minSize={CHAT_MIN_PX}
              maxSize={CHAT_MAX}
              className="flex min-w-0 flex-col"
            >
              <section className={CHAT_SHEET + " mr-2 mb-2"} aria-label="Chat">
                <ChatPane />
              </section>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          <main className="grid min-h-0 flex-1 grid-rows-2">
            <section
              className="flex min-h-0 min-w-0 flex-col"
              aria-label="Work"
            >
              <WorkPane />
            </section>
            <section className={CHAT_SHEET + " mx-2 mb-2"} aria-label="Chat">
              <ChatPane />
            </section>
          </main>
        )}
      </Tabs>
      <CommandPalette />
      <Toaster position="top-right" offset={{ top: 64, right: 16 }} />
    </TooltipProvider>
  )
}

function Header() {
  const { setPaletteOpen, recheckErp } = useShop.getState()
  return (
    <header className="@container/top flex h-16 shrink-0 items-center gap-3 px-4">
      {/* Brand, live status as a dot (details on hover), then the tabs: one bar, not two. */}
      <div className="mr-5 flex shrink-0 items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-(--dusk-ink) text-white dark:ring-1 dark:ring-white/10">
          <IconSparkles className="size-4" />
        </div>
        <h1 className="hidden font-heading text-[15px] leading-5 font-semibold tracking-tight @[720px]/top:block">
          Shop Assistant
        </h1>
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                className="relative flex size-1.5 shrink-0"
                aria-label={`Live on ${ERP_NAME}, data as of ${TODAY}`}
                role="img"
              >
                <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
              </span>
            }
          />
          <TooltipContent>
            Live on {ERP_NAME} · data as of {TODAY}
          </TooltipContent>
        </Tooltip>
      </div>
      <WorkTabs />
      <span className="flex-1" />
      <button
        type="button"
        aria-label="⌘K command menu"
        onClick={() => setPaletteOpen(true)}
        className="group hidden h-8 w-56 items-center gap-2 rounded-full bg-card px-3 text-sm text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-foreground/5 transition-colors hover:text-foreground sm:flex dark:bg-muted/50"
      >
        <IconSearch className="size-4" />
        <span className="flex-1 text-left">Ask or jump to…</span>
        <kbd className="rounded-md bg-muted px-1.5 font-mono text-[11px] text-muted-foreground">
          ⌘K
        </kbd>
      </button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="⌘K command menu"
        onClick={() => setPaletteOpen(true)}
        className="sm:hidden"
      >
        <IconSearch />
      </Button>
      <ThemeSwitcher />
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Re-check ERP"
              onClick={recheckErp}
            >
              <IconRefresh />
            </Button>
          }
        />
        <TooltipContent>Re-check ERP</TooltipContent>
      </Tooltip>
    </header>
  )
}
