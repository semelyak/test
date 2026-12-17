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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useMediaQuery } from "@/hooks/use-media-query"
import { TODAY } from "@/lib/dates"
import { ERP_NAME } from "@/lib/seed"
import { useShop } from "@/lib/store"
import { ChatPane } from "./chat/chat-pane"
import { CommandPalette } from "./command-palette"
import { ThemeSwitcher } from "./theme-switcher"
import { WorkPane } from "./work-pane"

/** Chat width limits: wide enough for its header and cards, never crowding out the work pane. */
const CHAT_MIN_PX = 360
const CHAT_MAX = "65%"
const WORK_MIN_PX = 420

/** The chat floats as one white sheet on the canvas: separation by value, not borders. */
const CHAT_SHEET =
  "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[22px] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.10)] dark:shadow-none"

export function AppShell() {
  const wide = useMediaQuery("(min-width: 1024px)")
  const layout = useDefaultLayout({
    id: "shop-assistant-split",
    storage: typeof window === "undefined" ? undefined : localStorage,
  })

  return (
    <TooltipProvider delay={200}>
      <div className="flex h-dvh flex-col overflow-hidden">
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
      </div>
      <CommandPalette />
      <Toaster position="top-right" offset={{ top: 64, right: 16 }} />
    </TooltipProvider>
  )
}

function Header() {
  const { setPaletteOpen, recheckErp } = useShop.getState()
  return (
    <header className="flex items-center gap-3 px-4 pt-3 pb-2">
      <div className="dusk-mesh relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] text-white">
        <span aria-hidden className="grain absolute inset-0 opacity-25 mix-blend-overlay" />
        <IconSparkles className="relative size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="font-heading text-[15px] leading-5 font-semibold tracking-tight">
          Shop Assistant
        </h1>
        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
          <span className="relative flex size-1.5 shrink-0" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-50 motion-reduce:animate-none" />
            <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
          </span>
          <span className="truncate">
            Live on {ERP_NAME} · {TODAY}
          </span>
        </p>
      </div>
      <button
        type="button"
        aria-label="⌘K command menu"
        onClick={() => setPaletteOpen(true)}
        className="group hidden h-8 w-60 items-center gap-2 rounded-full bg-card px-3 text-sm text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-foreground/5 transition-colors hover:text-foreground sm:flex dark:bg-muted/50"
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
