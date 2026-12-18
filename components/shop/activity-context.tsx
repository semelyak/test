"use client"

import { IconTrash } from "@tabler/icons-react"
import type * as React from "react"

import { Button } from "@/components/ui/button"
import { useShop } from "@/lib/store"
import { cn } from "@/lib/utils"

export function ActivityTab() {
  const log = useShop((s) => s.log)
  const undo = useShop((s) => s.undo)
  if (!log.length)
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        No commands yet.
      </p>
    )
  return (
    // One surface: rows split by hairlines, no card around them.
    <div className="pt-7 pb-6">
      <ul className="divide-y divide-foreground/[0.07] overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        {log.map((l) => {
          const canUndo =
            l.status === "ok" &&
            l.undo &&
            (Object.keys(l.undo.ops).length > 0 ||
              Object.keys(l.undo.jobs).length > 0)
          return (
            <li key={l.id} className="flex items-start gap-3 px-4 py-3">
              {/* Status as a dot: neutral when fine, colour only when it needs a look. */}
              <span
                aria-hidden
                className={cn(
                  "mt-[7px] size-1.5 shrink-0 rounded-full",
                  l.status === "ok" && "bg-foreground/25",
                  l.status === "proposed" && "bg-warning",
                  l.status === "error" && "bg-bad",
                  l.status === "undone" && "bg-foreground/15"
                )}
              />
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "text-sm text-pretty",
                    l.status === "undone" &&
                      "text-muted-foreground line-through"
                  )}
                >
                  {l.summary}
                </p>
                <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-xs text-muted-foreground">
                  {STATUS_LABEL[l.status] && (
                    <>
                      <span className="font-medium text-foreground">
                        {STATUS_LABEL[l.status]}
                      </span>
                      <span aria-hidden>·</span>
                    </>
                  )}
                  <span>{l.agent ?? l.source}</span>
                  <span aria-hidden>·</span>
                  <code className="font-mono text-[11px]" title={`${l.ms} ms`}>
                    {l.command}
                  </code>
                  {l.result && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{l.result}</span>
                    </>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-xs text-muted-foreground tabular">
                  {l.time}
                </span>
                {canUndo && (
                  <Button variant="ghost" size="sm" onClick={() => undo(l.id)}>
                    Undo
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Only states worth reading out loud get a word; "ok" is the quiet default. */
const STATUS_LABEL: Record<string, string> = {
  proposed: "Waiting for you",
  error: "Failed",
  undone: "Undone",
}

/** A board-style card with a two-tone header: title in ink, scope muted. */
function Panel({
  title,
  scope,
  action,
  children,
}: {
  title: string
  scope?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    // Title above, content in the shared frame: the same shape as board blocks.
    <section>
      <header className="mb-3 flex items-center gap-3">
        <h3 className="min-w-0 flex-1 truncate font-heading text-[17px] leading-5 tracking-tight">
          <span className="font-medium">{title}</span>
          {scope && <span className="text-muted-foreground"> · {scope}</span>}
        </h3>
        {action}
      </header>
      <div className="overflow-hidden rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        {children}
      </div>
    </section>
  )
}

export function ContextTab() {
  const chat = useShop((s) => s.chats.find((c) => c.id === s.activeChatId))
  const memory = useShop((s) => s.memory)
  const deleteChat = useShop((s) => s.deleteChat)
  const messages = chat?.messages.length ?? 0
  const turns = chat?.messages.filter((m) => m.role === "user").length ?? 0
  const chip =
    "inline-flex items-center gap-1 rounded-full bg-foreground/[0.05] px-2.5 py-1 text-xs"
  return (
    <div className="flex flex-col gap-10 pt-7 pb-6 text-sm">
      <Panel
        title={chat?.title ?? "New chat"}
        scope={`${messages} message${messages === 1 ? "" : "s"}, ${turns} turn${turns === 1 ? "" : "s"}`}
        action={
          chat && messages > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="-my-1 -mr-1.5 text-muted-foreground"
              onClick={() => deleteChat(chat.id)}
            >
              <IconTrash data-icon="inline-start" />
              Delete chat
            </Button>
          ) : undefined
        }
      >
        <p className="text-[13px] text-muted-foreground">
          What &ldquo;it&rdquo;, &ldquo;that job&rdquo; and &ldquo;same for next
          week&rdquo; refer to right now
        </p>
        {messages ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className={chip}>
              <span className="text-muted-foreground">View</span> Board
            </span>
            <span className={chip}>
              <span className="text-muted-foreground">Range</span> This week
            </span>
          </div>
        ) : (
          <p className="mt-2 text-muted-foreground">Nothing in focus yet.</p>
        )}
      </Panel>

      <Panel title="Memory" scope="shared by all chats">
        {memory.length ? (
          <ul className="-mx-2 flex flex-col">
            {memory.map((m) => (
              <li
                key={m.id}
                className="group/mem flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-foreground/[0.04]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-pretty">{m.text}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {m.badge} · {m.date}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Forget: ${m.text}`}
                  className="text-muted-foreground"
                  onClick={() =>
                    useShop.setState((s) => ({
                      memory: s.memory.filter((x) => x.id !== m.id),
                    }))
                  }
                >
                  <IconTrash />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            Nothing yet. Say &quot;remember that my default range is next
            week&quot;, or approve, dismiss or undo a recommended plan.
          </p>
        )}
      </Panel>

      <Panel title="View gaps" scope="views that couldn't be built">
        <p className="text-muted-foreground">No view has been refused yet.</p>
      </Panel>
    </div>
  )
}
