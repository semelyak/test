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
    <ul className="flex flex-col px-3 py-2">
      {log.map((l, i) => (
        <li
          key={l.id}
          className={cn("flex items-start gap-2 py-1.5", i > 0 && "border-t")}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                {l.agent ?? l.source}
              </Badge>
              <code className="font-mono">{l.command}</code>
              <span
                className={cn(
                  "font-medium",
                  l.status === "ok" && "text-ok",
                  l.status === "error" && "text-bad",
                  l.status === "proposed" && "text-primary",
                  l.status === "undone" && "text-muted-foreground line-through"
                )}
              >
                {l.status}
              </span>
              <span className="text-muted-foreground tabular">
                {l.ms} ms · {l.time}
              </span>
            </div>
            <p className="truncate text-sm">{l.summary}</p>
            {l.result && (
              <p className="text-xs text-muted-foreground">{l.result}</p>
            )}
          </div>
          {l.status === "ok" &&
            l.undo &&
            (Object.keys(l.undo.ops).length > 0 ||
              Object.keys(l.undo.jobs).length > 0) && (
              <Button variant="outline" size="sm" onClick={() => undo(l.id)}>
                Undo
              </Button>
            )}
        </li>
      ))}
    </ul>
  )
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
