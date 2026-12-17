"use client"

import { IconTrash } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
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
    // Same frame as the board: a white card on the canvas, rows split by hairlines.
    <div className="px-4 pt-1 pb-6">
      <ul className="divide-y divide-foreground/[0.06] rounded-2xl bg-card shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:shadow-none">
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

export function ContextTab() {
  const chat = useShop((s) => s.chats.find((c) => c.id === s.activeChatId))
  const memory = useShop((s) => s.memory)
  const deleteChat = useShop((s) => s.deleteChat)
  const label =
    "text-xs font-semibold tracking-wide text-muted-foreground uppercase"
  return (
    <div className="flex flex-col gap-4 p-4 text-sm">
      <section className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h3 className="flex-1 truncate font-semibold">
            {chat?.title ?? "New chat"}
          </h3>
          {chat && chat.messages.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => deleteChat(chat.id)}
            >
              <IconTrash data-icon="inline-start" />
              Delete chat
            </Button>
          )}
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          messages: {chat?.messages.length ?? 0} · turns:{" "}
          {chat?.messages.filter((m) => m.role === "user").length ?? 0}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h4 className={label}>
          Focus (what &quot;it&quot;, &quot;that job&quot;, &quot;same for next
          week&quot; mean)
        </h4>
        {chat?.messages.length ? (
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="font-mono">
              view: board
            </Badge>
            <Badge variant="secondary" className="font-mono">
              range: this week
            </Badge>
          </div>
        ) : (
          <p className="text-muted-foreground">Nothing in focus yet.</p>
        )}
      </section>

      <Separator />

      <section className="flex flex-col gap-2">
        <h4 className={label}>Memory — shared by all chats</h4>
        {memory.map((m) => (
          <div key={m.id} className="flex items-center gap-2">
            <Badge variant={m.badge === "Learned" ? "secondary" : "outline"}>
              {m.badge}
            </Badge>
            <span className="flex-1">{m.text}</span>
            <span className="text-xs text-muted-foreground">{m.date}</span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Delete ${m.text}`}
              onClick={() =>
                useShop.setState((s) => ({
                  memory: s.memory.filter((x) => x.id !== m.id),
                }))
              }
            >
              <IconTrash />
            </Button>
          </div>
        ))}
        {!memory.length && (
          <p className="text-muted-foreground">
            Nothing yet. Say &quot;remember that my default range is next
            week&quot;, or approve, dismiss or undo a recommended plan.
          </p>
        )}
      </section>

      <Separator />

      <section className="flex flex-col gap-2">
        <h4 className={label}>View gaps — views that could not be built</h4>
        <p className="text-muted-foreground">No view has been refused yet.</p>
      </section>
    </div>
  )
}
