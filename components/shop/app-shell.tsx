"use client"

import { IconCommand, IconRefresh, IconSparkles } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { TODAY } from "@/lib/dates"
import { ERP_NAME } from "@/lib/seed"
import { useShop } from "@/lib/store"
import { ChatPane } from "./chat/chat-pane"
import { CommandPalette } from "./command-palette"
import { ThemeSwitcher } from "./theme-switcher"
import { WorkPane } from "./work-pane"

export function AppShell() {
  return (
    <TooltipProvider delay={200}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <Header />
        <main className="grid min-h-0 flex-1 grid-rows-2 lg:grid-cols-[53fr_47fr] lg:grid-rows-1">
          <section
            className="flex min-h-0 min-w-0 flex-col border-b lg:border-r lg:border-b-0"
            aria-label="Work"
          >
            <WorkPane />
          </section>
          <section className="flex min-h-0 min-w-0 flex-col" aria-label="Chat">
            <ChatPane />
          </section>
        </main>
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
        <h1 className="font-heading text-base leading-5 font-semibold">Shop Assistant</h1>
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
