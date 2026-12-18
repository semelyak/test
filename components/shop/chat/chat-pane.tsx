"use client"

import {
  IconEraser,
  IconCopy,
  IconMessage,
  IconRefresh,
  IconThumbDown,
  IconThumbUp,
  IconEdit,
  IconLayoutSidebarRightCollapse,
  IconChevronDown,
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
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import type * as React from "react"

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
import { Message, MessageContent } from "@/components/ui/message"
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
import { FitCard, PlanCard, PlanConfirm } from "./cards"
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
    <div className="@container/chat-head flex h-16 shrink-0 items-center gap-1 border-b border-foreground/[0.08] px-3">
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="min-w-0 justify-start gap-2 px-2 text-[15px] font-medium"
                  >
                    <IconSparkles data-icon="inline-start" />
                    <span className="truncate">
                      {chat && !empty ? chat.title : "New chat"}
                    </span>
                    <IconChevronDown
                      data-icon="inline-end"
                      className="text-muted-foreground"
                    />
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
                size="icon-sm"
                aria-label="Clear context"
                disabled={!!answering || empty}
                onClick={clearContext}
                className="text-muted-foreground"
              >
                <IconEraser />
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
              size="icon-sm"
              aria-label="New chat"
              onClick={newChat}
              className="text-muted-foreground"
            >
              <IconEdit />
            </Button>
          }
        />
        <TooltipContent>Start a new chat</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Hide chat"
              aria-keyshortcuts="Meta+J"
              onClick={() => useShop.getState().setChatOpen(false)}
              className="text-muted-foreground"
            >
              <IconLayoutSidebarRightCollapse />
            </Button>
          }
        />
        <TooltipContent>Hide chat · ⌘J</TooltipContent>
      </Tooltip>
    </div>
  )
}

/* ───────────── Catch-up: "While you were away" ───────────── */

/**
 * The assistant's welcome-back message: what changed in the shop since the last
 * visit. Each row jumps to its card; the message scrolls away like any answer.
 */
function CatchUpNote() {
  const catchUp = useShop((s) => s.catchUp)
  const { openCatchUpItem } = useShop.getState()
  const [all, setAll] = useState(false)
  const n = catchUp.items.length
  if (!n) return null
  const shown = all ? catchUp.items : catchUp.items.slice(0, 3)
  return (
    <div className="flex flex-col gap-3">
      <p className="max-w-[65ch] text-sm leading-[1.625] text-pretty">
        <span className="font-medium">Welcome back.</span>{" "}
        {n >= 3
          ? "Two late materials have no floor fix, Powder Coating is overloaded tomorrow and the purchasing bot is waiting on you."
          : `${n} thing${n === 1 ? "" : "s"} changed while you were away.`}{" "}
        <span className="text-muted-foreground">
          Last here {catchUp.lastHere}.
        </span>
      </p>
      <div className="@container/cu -mx-4">
        <ul className="flex max-h-56 flex-col divide-y divide-foreground/[0.06] overflow-y-auto">
          {shown.map((it) => (
            <li key={it.id}>
              {/* Wide: label · text · time on one line. Narrow: the text leads, its
                  label and time sit quietly underneath, so nothing truncates to mush. */}
              <button
                type="button"
                onClick={() => openCatchUpItem(it)}
                className="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-2 rounded-lg px-4 py-2 text-left text-[13px] transition-colors outline-none hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-ring/50 @[440px]/cu:grid-cols-[6rem_1fr_auto]"
              >
                <span className="order-2 col-span-2 truncate text-xs text-muted-foreground @[440px]/cu:order-none @[440px]/cu:col-span-1">
                  {it.label}
                  <span className="@[440px]/cu:hidden"> · {it.time}</span>
                </span>
                <span className="col-span-2 min-w-0 truncate @[440px]/cu:col-span-1">
                  {it.text}
                </span>
                <span className="hidden shrink-0 text-xs text-muted-foreground tabular @[440px]/cu:inline">
                  {it.time}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {n > 3 && (
          <Button
            variant="link"
            size="xs"
            className="mt-0.5 h-auto px-4 pb-1 text-muted-foreground"
            onClick={() => setAll((v) => !v)}
          >
            {all ? "Show fewer" : `Show ${n - 3} more`}
          </Button>
        )}
      </div>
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
          {/* pb-12 clears the bottom fade (40px), so the last answer is never washed out. */}
          <MessageScrollerContent className="gap-6 px-5 pt-4 pb-12">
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
            {messages.length > 0 && (
              <MessageScrollerItem messageId="day">
                <Marker variant="separator" className="text-xs">
                  Today
                </Marker>
              </MessageScrollerItem>
            )}
            {messages.map((m) => (
              <MessageScrollerItem
                key={m.id}
                messageId={m.id}
                // Land on the latest question, or on the welcome-back catch-up.
                scrollAnchor={
                  m.role === "user" || m.parts.some((p) => p.kind === "catchUp")
                }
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
      <div className="group/msg flex flex-col items-end">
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
        <MessageActions chatId={chatId} message={m} />
      </div>
    )
  }
  return (
    <div className="group/msg flex flex-col">
      <Message align="start">
        {/* No avatar and no cards: the answer's parts read as sections of one note,
          split by hairlines (a plan's Apply/Not now sits right under its plan). */}
        <MessageContent className="w-full gap-0 [&>*]:py-3.5 [&>*+*]:border-foreground/[0.07] [&>*+*:not([data-part=actions])]:border-t [&>*:first-child]:pt-0 [&>*:last-child]:pb-0 [&>[data-part=actions]]:pt-0">
          {m.pending ? (
            <>
              <p className="flex items-center gap-2 leading-6 text-muted-foreground">
                <Spinner /> Thinking…
              </p>
              <Skeleton className="h-28 rounded-xl" />
            </>
          ) : (
            groupImpact(m.parts).map((p, i) =>
              Array.isArray(p) ? (
                <ImpactViews key={i} data-part="impact">
                  {p.map((w, j) => (
                    <PartView
                      key={j}
                      part={w}
                      chatId={chatId}
                      msgId={m.id}
                      liveForms={liveForms}
                      runAction={runAction}
                    />
                  ))}
                </ImpactViews>
              ) : (
                <div key={i} data-part={p.kind} className="min-w-0">
                  <PartView
                    part={p}
                    chatId={chatId}
                    msgId={m.id}
                    liveForms={liveForms}
                    runAction={runAction}
                  />
                </div>
              )
            )
          )}
        </MessageContent>
      </Message>
      {!m.pending && <MessageActions chatId={chatId} message={m} />}
    </div>
  )
}

/** Plain text of a message, for copying and quoting. */
function messageText(m: ChatMessage) {
  return m.parts
    .flatMap((p) => (p.kind === "text" ? [p.text] : []))
    .join("\n\n")
}

const fmtTime = (t: number) =>
  new Date(t).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })

/**
 * Quiet actions under a message, shown on hover or keyboard focus: when it was
 * said, then Reply, Copy and (for answers) Like, Dislike and Regenerate.
 */
function MessageActions({
  chatId,
  message: m,
}: {
  chatId: string
  message: ChatMessage
}) {
  const [vote, setVote] = useState<"up" | "down" | null>(null)
  const answering = useShop((s) => s.answering)
  const assistant = m.role === "assistant"
  const text = messageText(m)
  const act = (
    label: string,
    icon: React.ReactNode,
    onClick: () => void,
    opts: { pressed?: boolean; disabled?: boolean } = {}
  ) => (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            aria-pressed={opts.pressed}
            disabled={opts.disabled}
            onClick={onClick}
            className={cn(
              "size-7 text-muted-foreground hover:text-foreground active:scale-[0.94]",
              opts.pressed && "bg-foreground/[0.06] text-foreground"
            )}
          >
            {icon}
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
  const regenerate = () => {
    const chat = useShop.getState().chats.find((c) => c.id === chatId)
    const i = chat?.messages.findIndex((x) => x.id === m.id) ?? -1
    const ask = chat?.messages
      .slice(0, Math.max(0, i))
      .reverse()
      .find((x) => x.role === "user")
    const q = ask && messageText(ask)
    if (q) useShop.getState().send(q)
  }
  return (
    <div
      className={cn(
        "mt-1.5 flex items-center gap-0.5 text-[13px] text-muted-foreground",
        // Out of the way until the message is in hand; always there on touch.
        "opacity-0 transition-opacity duration-150 ease-out group-focus-within/msg:opacity-100 group-hover/msg:opacity-100 [@media(hover:none)]:opacity-100",
        !assistant && "flex-row-reverse"
      )}
    >
      <span className={cn("tabular", assistant ? "me-1.5" : "ms-1.5")}>
        {fmtTime(m.time)}
      </span>
      {assistant && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[13px] font-normal text-muted-foreground hover:text-foreground"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("chat:reply", { detail: text || "this" })
            )
          }
        >
          <IconMessage data-icon="inline-start" />
          Reply
        </Button>
      )}
      {text &&
        act("Copy", <IconCopy />, () => {
          navigator.clipboard?.writeText(text)
          toast.success("Copied")
        })}
      {assistant && (
        <>
          {act(
            "Good answer",
            <IconThumbUp />,
            () => setVote((v) => (v === "up" ? null : "up")),
            { pressed: vote === "up" }
          )}
          {act(
            "Bad answer",
            <IconThumbDown />,
            () => setVote((v) => (v === "down" ? null : "down")),
            { pressed: vote === "down" }
          )}
          {act("Regenerate", <IconRefresh />, regenerate, {
            disabled: !!answering,
          })}
        </>
      )}
    </div>
  )
}

/**
 * In an answer that proposes a plan, the supporting views (Gantt and load "with this
 * change") fold into one "Show impact" block, so the answer reads sentence → plan →
 * decision. Other answers keep their widgets inline.
 */
function groupImpact(parts: Part[]): (Part | Part[])[] {
  if (!parts.some((p) => p.kind === "plan")) return parts
  const out: (Part | Part[])[] = []
  let group: Part[] | null = null
  for (const p of parts) {
    if (p.kind === "widget" && p.overlayPlanId) {
      if (!group) out.push((group = []))
      group.push(p)
    } else out.push(p)
  }
  return out
}

function ImpactViews({
  children,
  ...props
}: { children: React.ReactNode } & React.ComponentProps<"div">) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-3" {...props}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-1.5 self-start rounded-md text-[13px] text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <IconChevronDown
          aria-hidden
          className={cn(
            "size-3.5 transition-transform duration-200 ease-out",
            open && "rotate-180"
          )}
        />
        {open ? "Hide impact" : "Show impact on the schedule and load"}
      </button>
      {open && children}
    </div>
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
    case "catchUp":
      return <CatchUpNote />
    case "jobForm":
      return (
        <JobForm formId={p.formId} live={liveForms.get(p.formId) === msgId} />
      )
    case "note":
      return (
        <div
          className={cn(
            "flex items-start gap-2 text-sm",
            p.tone === "warning" && "text-foreground"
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
    case "actions": {
      // A plan's Apply/Cancel pair is a confirmation, not a row of suggestions.
      const apply = p.actions.find((a) => a.run.kind === "applyPlan")
      const cancel = p.actions.find((a) => a.run.kind === "cancelPlan")
      if (apply?.run.kind === "applyPlan")
        return (
          <PlanConfirm
            planId={apply.run.planId}
            onApply={() => runAction(chatId, msgId, apply.id)}
            onCancel={
              cancel ? () => runAction(chatId, msgId, cancel.id) : undefined
            }
          />
        )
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
  const inputRef = useRef<HTMLInputElement>(null)
  // "Reply" on an answer quotes it into the field and puts the cursor after it.
  useEffect(() => {
    const onReply = (e: Event) => {
      const q = String((e as CustomEvent<string>).detail).replace(/\s+/g, " ")
      setDraft(
        `About “${q.length > 60 ? q.slice(0, 60).trimEnd() + "…" : q}”: `
      )
      requestAnimationFrame(() => inputRef.current?.focus())
    }
    window.addEventListener("chat:reply", onReply)
    return () => window.removeEventListener("chat:reply", onReply)
  }, [])
  return (
    <form
      className="px-4 pt-1 pb-3"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {/* ReUI-style composer: one outlined field, the mic inside it, send once there's text. */}
      <div className="flex items-center gap-1 rounded-xl bg-card py-1.5 ps-3.5 pe-1.5 ring-1 ring-foreground/[0.12] transition-shadow focus-within:ring-foreground/30">
        <Input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={listening ? "Listening…" : "Ask me anything"}
          className="h-8 flex-1 border-0 bg-transparent! px-0 shadow-none focus-visible:ring-0"
          aria-label="Message"
        />
        {answering === activeId && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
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
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant={listening ? "destructive" : "ghost"}
                size="icon-sm"
                aria-label="Talk"
                className={cn(
                  !listening && "text-muted-foreground",
                  listening && "animate-pulse"
                )}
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
        {draft.trim() && (
          <Button
            type="submit"
            size="icon-sm"
            aria-label="Send"
            className="rounded-lg active:scale-[0.94]"
          >
            <IconArrowUp />
          </Button>
        )}
      </div>
      {/* Quiet footer: how answers come back. Everything else lives in ⌘K. */}
      <div className="mt-1.5 flex items-center gap-1 px-1 text-xs text-muted-foreground">
        <button
          type="button"
          aria-pressed={readAloud}
          onClick={() => setReadAloud((v) => !v)}
          className="flex h-7 items-center gap-1.5 rounded-md px-1.5 transition-colors hover:bg-foreground/[0.05] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {readAloud ? (
            <IconVolume className="size-3.5" aria-hidden />
          ) : (
            <IconVolumeOff className="size-3.5" aria-hidden />
          )}
          Read aloud {readAloud ? "on" : "off"}
        </button>
      </div>
    </form>
  )
}
