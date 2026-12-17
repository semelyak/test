"use client"

import {
  IconEraser,
  IconMessagePlus,
  IconMessages,
  IconClick,
  IconMicrophone,
  IconArrowUp,
  IconAlertTriangle,
  IconInfoCircle,
  IconSparkles,
  IconPlayerStopFilled,
  IconTrash,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react"
import { useState } from "react"

import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Marker } from "@/components/ui/marker"
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useNow } from "@/hooks/use-now"
import { timeAgo } from "@/lib/dates"
import { useShop } from "@/lib/store"
import type { ChatMessage, Part } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ActionButton } from "../action-button"
import { Widget } from "../widget"
import { FitCard, PlanCard } from "./cards"
import { JobForm } from "./job-form"

export const EXAMPLES = [
  "Add a new job",
  "Can we fit the Hale kitchen, 40 hours, before 12 Dec?",
  "What needs me?",
  "Add a widget for my staff allocated by station",
  "Gantt for next week by work centre",
  "Who's working?",
  "What's due this week?",
]

export function ChatPane() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatHeader />
      <CatchUp />
      <Thread />
      <Composer />
    </div>
  )
}

/* ───────────── Header and chat list ───────────── */

function ChatHeader() {
  const now = useNow()
  const chats = useShop((s) => s.chats)
  const activeId = useShop((s) => s.activeChatId)
  const answering = useShop((s) => s.answering)
  const { selectChat, newChat, clearContext, deleteChat } = useShop.getState()
  const chat = chats.find((c) => c.id === activeId)
  const empty = !chat?.messages.length
  return (
    <div className="@container/chat-head flex items-center gap-1 px-3 pt-2.5 pb-2">
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="min-w-0 justify-start px-2 font-medium"
                  >
                    <IconMessages data-icon="inline-start" />
                    <span className="truncate">
                      {chat && !empty ? chat.title : "New chat"}
                    </span>
                  </Button>
                }
              />
            }
          />
          <TooltipContent>Your chats</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="start" className="max-h-72 w-80">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Your chats</DropdownMenuLabel>
            {chats.filter((c) => c.messages.length).length === 0 && (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                No chats yet. Ask something to start one.
              </p>
            )}
            {chats
              .filter((c) => c.messages.length)
              .map((c) => (
                <DropdownMenuItem
                  key={c.id}
                  onClick={() => selectChat(c.id)}
                  className={cn("group h-10", c.id === activeId && "bg-muted")}
                >
                  <span className="min-w-0 flex-1 truncate">{c.title}</span>
                  {answering === c.id ? (
                    <Spinner aria-label="Answering" />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {timeAgo((now - c.updatedAt) / 60_000)}
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Delete chat ${c.title}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteChat(c.id)
                    }}
                  >
                    <IconTrash />
                  </Button>
                </DropdownMenuItem>
              ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="flex-1" />
      <Tooltip>
        <TooltipTrigger
          render={
            <span>
              <Button
                variant="ghost"
                disabled={!!answering || empty}
                onClick={clearContext}
                className="@max-[520px]/chat-head:w-8 @max-[520px]/chat-head:px-0"
              >
                <IconEraser data-icon="inline-start" />
                <span className="@max-[520px]/chat-head:sr-only">
                  Clear context
                </span>
              </Button>
            </span>
          }
        />
        <TooltipContent>
          {answering
            ? "Wait for the answer or press Stop"
            : "The assistant forgets this chat so far; the messages stay"}
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              onClick={newChat}
              className="@max-[520px]/chat-head:w-8 @max-[520px]/chat-head:px-0"
            >
              <IconMessagePlus data-icon="inline-start" />
              <span className="@max-[520px]/chat-head:sr-only">New chat</span>
            </Button>
          }
        />
        <TooltipContent>Start a new chat</TooltipContent>
      </Tooltip>
    </div>
  )
}

/* ───────────── Catch-up: "While you were away" ───────────── */

function CatchUp() {
  const catchUp = useShop((s) => s.catchUp)
  const { dismissCatchUp, openCatchUpItem } = useShop.getState()
  const [all, setAll] = useState(false)
  if (catchUp.dismissed || !catchUp.items.length) return null
  const shown = all ? catchUp.items : catchUp.items.slice(0, 3)
  return (
    <div className="mx-3 mb-1 rounded-xl bg-background p-3 dark:bg-background/50">
      <div className="flex items-baseline gap-2">
        <p className="text-sm font-medium">While you were away</p>
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          last here {catchUp.lastHere}
        </p>
        <Button
          variant="ghost"
          size="xs"
          className="-my-1 text-muted-foreground"
          onClick={dismissCatchUp}
        >
          Dismiss
        </Button>
      </div>
      {catchUp.items.length >= 3 && (
        <p className="mt-1 max-w-[65ch] text-[13px] leading-5 text-muted-foreground">
          Two late materials have no floor fix, Powder Coating is overloaded
          tomorrow and the purchasing bot is waiting on you.
        </p>
      )}
      <ul className="mt-2 flex max-h-40 flex-col overflow-y-auto">
        {shown.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              onClick={() => openCatchUpItem(it)}
              className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[13px] transition-colors hover:bg-foreground/[0.04]"
            >
              <span className="w-24 shrink-0 truncate text-xs text-muted-foreground">
                {it.label}
              </span>
              <span className="min-w-0 flex-1 truncate">{it.text}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular">
                {it.time}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {catchUp.items.length > 3 && (
        <Button
          variant="link"
          size="xs"
          className="mt-1 h-auto px-0 text-muted-foreground"
          onClick={() => setAll((v) => !v)}
        >
          {all ? "Show fewer" : `Show ${catchUp.items.length - 3} more`}
        </Button>
      )}
    </div>
  )
}

/* ───────────── Thread ───────────── */

function Thread() {
  const chat = useShop((s) => s.chats.find((c) => c.id === s.activeChatId))
  const send = useShop((s) => s.send)
  const messages = chat?.messages ?? []
  // Only the latest copy of a job form is live; earlier copies collapse.
  const lastForm = new Map<string, string>()
  for (const m of messages)
    for (const p of m.parts)
      if (p.kind === "jobForm") lastForm.set(p.formId, m.id)

  return (
    <MessageScrollerProvider autoScroll key={chat?.id}>
      <MessageScroller className="min-h-0 flex-1">
        <MessageScrollerViewport>
          <MessageScrollerContent className="gap-6 px-5 py-4">
            {!messages.length && (
              <MessageScrollerItem messageId="empty">
                <div className="flex flex-col gap-5 pt-8 pb-2">
                  <div>
                    <h2 className="font-heading text-2xl leading-8 tracking-tight text-balance">
                      <span className="text-muted-foreground">
                        Good morning.
                      </span>{" "}
                      <span className="font-medium">
                        What should we look at?
                      </span>
                    </h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Ask by typing, or hold the mic and speak. ⌘K for
                      everything else.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {EXAMPLES.map((e) => (
                      <Button
                        key={e}
                        variant="secondary"
                        size="sm"
                        onClick={() => send(e)}
                      >
                        {e}
                      </Button>
                    ))}
                  </div>
                </div>
              </MessageScrollerItem>
            )}
            {messages.map((m) => (
              <MessageScrollerItem
                key={m.id}
                messageId={m.id}
                scrollAnchor={m.role === "user"}
              >
                <MessageView
                  chatId={chat!.id}
                  message={m}
                  liveForms={lastForm}
                />
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}

function MessageView({
  chatId,
  message: m,
  liveForms,
}: {
  chatId: string
  message: ChatMessage
  liveForms: Map<string, string>
}) {
  const runAction = useShop((s) => s.runAction)
  if (m.role === "divider") {
    return (
      <Marker variant="separator" className="text-xs">
        Context cleared · the assistant starts fresh from here
      </Marker>
    )
  }
  if (m.role === "user") {
    const t = m.parts[0]?.kind === "text" ? m.parts[0].text : ""
    return (
      <Message align="end">
        <MessageContent>
          <Bubble align="end" className="max-w-[85%]">
            <BubbleContent className="rounded-2xl rounded-br-md bg-muted! px-3.5 py-2 text-foreground!">
              {m.via === "voice" && (
                <IconMicrophone
                  className="mr-1.5 inline size-3.5 align-[-2px] text-muted-foreground"
                  aria-label="Said by voice"
                />
              )}
              {m.via === "button" && (
                <IconClick
                  className="mr-1.5 inline size-3.5 align-[-2px] text-muted-foreground"
                  aria-label="Clicked"
                />
              )}
              {t}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    )
  }
  return (
    <Message align="start">
      <MessageAvatar className="mt-0.5 size-6 min-w-6 self-start bg-foreground text-background">
        <IconSparkles className="size-3.5" />
      </MessageAvatar>
      <MessageContent className="gap-3">
        {m.pending ? (
          <>
            <p className="flex items-center gap-2 leading-6 text-muted-foreground">
              <Spinner /> Thinking…
            </p>
            <Skeleton className="h-28 rounded-xl" />
          </>
        ) : (
          m.parts.map((p, i) => (
            <PartView
              key={i}
              part={p}
              chatId={chatId}
              msgId={m.id}
              liveForms={liveForms}
              runAction={runAction}
            />
          ))
        )}
      </MessageContent>
    </Message>
  )
}

function PartView({
  part: p,
  chatId,
  msgId,
  liveForms,
  runAction,
}: {
  part: Part
  chatId: string
  msgId: string
  liveForms: Map<string, string>
  runAction: (chatId: string, msgId: string, actionId: string) => void
}) {
  switch (p.kind) {
    case "text":
      return (
        <p className="max-w-[65ch] text-sm leading-[1.625] text-pretty">
          {p.text}
        </p>
      )
    case "plan":
      return <PlanCard planId={p.planId} />
    case "widget":
      return (
        <Widget spec={p.spec} place="chat" overlayPlanId={p.overlayPlanId} />
      )
    case "fit":
      return <FitCard fit={p.fit} />
    case "jobForm":
      return (
        <JobForm formId={p.formId} live={liveForms.get(p.formId) === msgId} />
      )
    case "note":
      return (
        <div
          className={cn(
            "flex items-start gap-2 rounded-xl px-3 py-2 text-sm",
            p.tone === "warning" ? "bg-warning/10" : "bg-background"
          )}
        >
          {p.tone === "warning" ? (
            <IconAlertTriangle
              className="mt-0.5 size-4 shrink-0 text-warning"
              aria-hidden
            />
          ) : (
            <IconInfoCircle
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
          )}
          {p.text}
        </div>
      )
    case "actions":
      return (
        <div className="flex flex-wrap gap-2">
          {p.actions.map((a) => (
            <ActionButton
              key={a.id}
              label={a.label}
              primary={a.primary}
              effect={a.effect}
              used={a.used}
              stacked
              onClick={() => runAction(chatId, msgId, a.id)}
            />
          ))}
        </div>
      )
  }
}

/* ───────────── Composer ───────────── */

function Composer() {
  const [draft, setDraft] = useState("")
  const [readAloud, setReadAloud] = useState(false)
  const [listening, setListening] = useState(false)
  const answering = useShop((s) => s.answering)
  const activeId = useShop((s) => s.activeChatId)
  const { send, stop } = useShop.getState()
  const submit = () => {
    if (!draft.trim()) return
    send(draft)
    setDraft("")
  }
  return (
    <form
      className="px-3 pt-1 pb-3"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="flex items-center gap-1 rounded-2xl bg-background p-1.5 ring-1 ring-foreground/[0.06] transition-shadow focus-within:ring-foreground/20 dark:bg-background/60">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant={listening ? "destructive" : "ghost"}
                size="icon"
                aria-label="Talk"
                className={cn(listening && "animate-pulse")}
                onPointerDown={() => setListening(true)}
                onPointerUp={() => setListening(false)}
                onPointerLeave={() => setListening(false)}
              >
                <IconMicrophone />
              </Button>
            }
          />
          <TooltipContent>
            Hold to talk, or press Space to start and stop
          </TooltipContent>
        </Tooltip>
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            listening ? "Listening…" : "Ask, or tell it to do something…"
          }
          className="h-8 flex-1 border-0 bg-transparent! px-1.5 shadow-none focus-visible:ring-0"
          aria-label="Message"
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Read answers aloud"
                className="text-muted-foreground"
                aria-pressed={readAloud}
                onClick={() => setReadAloud((v) => !v)}
              >
                {readAloud ? <IconVolume /> : <IconVolumeOff />}
              </Button>
            }
          />
          <TooltipContent>Read answers aloud</TooltipContent>
        </Tooltip>
        {answering === activeId && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label="Stop"
                  onClick={stop}
                >
                  <IconPlayerStopFilled />
                </Button>
              }
            />
            <TooltipContent>Stop the answer</TooltipContent>
          </Tooltip>
        )}
        <Button
          type="submit"
          size="icon"
          aria-label="Send"
          disabled={!draft.trim()}
          className="rounded-full"
        >
          <IconArrowUp />
        </Button>
      </div>
    </form>
  )
}
