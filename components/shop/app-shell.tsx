"use client"

import {
  IconArrowUp,
  IconLayoutSidebarRightExpand,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSparkles,
} from "@tabler/icons-react"
import { useEffect, useState } from "react"

import { useDefaultLayout, usePanelRef } from "react-resizable-panels"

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
import { cn } from "@/lib/utils"
import { ChatPane } from "./chat/chat-pane"
import { CommandPalette } from "./command-palette"
import { ThemeSwitcher } from "./theme-switcher"
import { WorkPane, WorkTabs } from "./work-pane"

/** Chat width limits: wide enough for its header and cards, never crowding out the work pane. */
/** A narrow docked chat by default, so the board gets most of the screen. */
const CHAT_DEFAULT_PX = 410
const CHAT_MIN_PX = 360
const CHAT_MAX = "65%"
const WORK_MIN_PX = 420

/** One surface: the chat is docked full height, set apart by a single vertical hairline. */
const CHAT_SHEET =
  "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card"

export function AppShell() {
  const wide = useMediaQuery("(min-width: 1024px)")
  const tab = useShop((s) => s.tab)
  const setTab = useShop((s) => s.setTab)
  // Open by default on wide screens, folded into the Ask bar on narrow ones.
  const chatPref = useShop((s) => s.chatOpen)
  const open = chatPref ?? wide
  const setChatOpen = useShop((s) => s.setChatOpen)
  const chatPanel = usePanelRef()
  useEffect(() => {
    if (!wide) return
    const p = chatPanel.current
    if (!p) return
    if (open && p.isCollapsed()) p.expand()
    if (!open && !p.isCollapsed()) p.collapse()
  }, [open, wide, chatPanel])
  // ⌘J shows or hides the chat from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "j" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        const st = useShop.getState()
        st.setChatOpen(!(st.chatOpen ?? wide))
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [wide])
  const layout = useDefaultLayout({
    // New key: an old saved split would otherwise override the new default width.
    id: "shop-assistant-split-v4",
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
        {!wide && <Header />}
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
              {/* The top bar belongs to the work area; the chat runs the full height beside it. */}
              <Header />
              <section
                className="flex min-h-0 min-w-0 flex-1 flex-col"
                aria-label="Work"
              >
                <WorkPane />
              </section>
            </ResizablePanel>
            {/* The one line that splits the screen; it is also the resize grip. */}
            <ResizableHandle
              aria-label="Resize chat"
              className="w-px bg-foreground/[0.08] transition-colors after:w-2 hover:bg-foreground/20 data-[separator=active]:bg-foreground/30"
            />
            <ResizablePanel
              id="chat"
              panelRef={chatPanel}
              collapsible
              collapsedSize={0}
              // Dragged shut (or open) by hand: keep the toggle and Ask bar in step.
              onResize={() => {
                const c = chatPanel.current?.isCollapsed()
                if (c !== undefined && c === open) setChatOpen(!c)
              }}
              defaultSize={CHAT_DEFAULT_PX}
              minSize={CHAT_MIN_PX}
              maxSize={CHAT_MAX}
              className="flex min-w-0 flex-col"
            >
              <section className={CHAT_SHEET} aria-label="Chat">
                <ChatPane />
              </section>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          <main
            className={cn(
              "grid min-h-0 flex-1",
              open ? "grid-rows-2" : "grid-rows-1"
            )}
          >
            <section
              className="flex min-h-0 min-w-0 flex-col"
              aria-label="Work"
            >
              <WorkPane />
            </section>
            {open && (
              <section
                className={CHAT_SHEET + " border-t border-foreground/[0.08]"}
                aria-label="Chat"
              >
                <ChatPane />
              </section>
            )}
          </main>
        )}
        {!open && <AskBar />}
      </Tabs>
      <CommandPalette />
      <Toaster position="top-right" offset={{ top: 64, right: 16 }} />
    </TooltipProvider>
  )
}

/**
 * The chat, folded away: one line to ask from, floating at the bottom right.
 * Sending opens the chat with the answer; a badge says when a plan is waiting.
 */
function AskBar() {
  const [draft, setDraft] = useState("")
  const waiting = useShop(
    (s) => Object.values(s.plans).filter((p) => p.status === "pending").length
  )
  const { send, setChatOpen } = useShop.getState()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!draft.trim()) return
        setChatOpen(true)
        send(draft)
        setDraft("")
      }}
      className="fixed right-5 bottom-5 z-50 flex h-12 w-[min(400px,calc(100vw-2.5rem))] items-center gap-2 rounded-full bg-card ps-4 pe-1.5 shadow-[0_12px_32px_-10px_rgb(0_0_0/0.3),0_2px_6px_-2px_rgb(0_0_0/0.12)] ring-1 ring-foreground/10 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
    >
      {/* Narrow screens have no side margin for the floating Add block: it lives here. */}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Add a block to the board"
        onClick={() => useShop.getState().setPaletteOpen(true, "add")}
        className="-ms-2.5 rounded-full text-muted-foreground lg:hidden"
      >
        <IconPlus />
      </Button>
      <IconSparkles
        className="size-4 shrink-0 text-muted-foreground"
        aria-hidden
      />
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Ask, or tell it to do something…"
        aria-label="Ask the assistant"
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
      {waiting > 0 && !draft && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium transition-colors hover:bg-warning/25"
        >
          <span aria-hidden className="size-1.5 rounded-full bg-warning" />
          {waiting} {waiting === 1 ? "plan" : "plans"} waiting
        </button>
      )}
      {draft.trim() ? (
        <Button
          type="submit"
          size="icon-sm"
          aria-label="Send"
          className="rounded-full active:scale-[0.94]"
        >
          <IconArrowUp />
        </Button>
      ) : (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Open chat"
                aria-keyshortcuts="Meta+J"
                className="rounded-full text-muted-foreground"
                onClick={() => setChatOpen(true)}
              >
                <IconLayoutSidebarRightExpand />
              </Button>
            }
          />
          <TooltipContent>Open chat · ⌘J</TooltipContent>
        </Tooltip>
      )}
    </form>
  )
}

function Header() {
  const { setPaletteOpen, recheckErp } = useShop.getState()
  return (
    <header className="@container/top flex h-16 shrink-0 items-center gap-3 border-b border-foreground/[0.08] px-4">
      {/* Brand, live status as a dot (details on hover), then the tabs: one bar, not two. */}
      <div className="mr-1 flex shrink-0 items-center gap-2.5 sm:mr-5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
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
        className="group hidden h-8 w-56 items-center gap-2 rounded-full bg-foreground/[0.04] px-3 text-sm text-muted-foreground ring-1 ring-foreground/[0.06] transition-colors hover:text-foreground @[900px]/top:flex dark:bg-muted/50"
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
        className="@[900px]/top:hidden"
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
              // Phones keep the bar to what fits; Re-check is also in ⌘K.
              className="max-sm:hidden"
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
