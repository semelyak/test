"use client"

import { IconCommand, IconRefresh, IconSparkles } from "@tabler/icons-react"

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
              withHandle
              aria-label="Resize chat"
              className="transition-colors hover:bg-ring data-[separator=active]:bg-ring"
            />
            <ResizablePanel
              id="chat"
              defaultSize="47%"
              minSize={CHAT_MIN_PX}
              maxSize={CHAT_MAX}
              className="flex min-w-0 flex-col"
            >
              <section
                className="flex min-h-0 min-w-0 flex-1 flex-col"
                aria-label="Chat"
              >
                <ChatPane />
              </section>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          <main className="grid min-h-0 flex-1 grid-rows-2">
            <section
              className="flex min-h-0 min-w-0 flex-col border-b"
              aria-label="Work"
            >
              <WorkPane />
            </section>
            <section
              className="flex min-h-0 min-w-0 flex-col"
              aria-label="Chat"
            >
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
    <header className="flex items-center gap-3 border-b bg-card px-4 py-2">
      <div className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
        <IconSparkles className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="font-heading text-base leading-5 font-semibold">
          Shop Assistant
        </h1>
        <p className="truncate text-xs text-muted-foreground">
          Prototype · live on {ERP_NAME} · {TODAY}
        </p>
      </div>
      <ThemeSwitcher />
      <Button
        variant="outline"
        aria-label="⌘K command menu"
        onClick={() => setPaletteOpen(true)}
      >
        <IconCommand data-icon="inline-start" />K
      </Button>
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
