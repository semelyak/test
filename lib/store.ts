"use client"

import { toast } from "sonner"
import { create } from "zustand"

import { missingFields, respond, type Reply } from "./assistant"
import { fmtDay, TODAY } from "./dates"
import { ERP_NAME, seedData } from "./seed"
import { seedCards, seedCatchUp, seedLog } from "./seed-ui"
import {
  applyChanges,
  newId,
  personName,
  placeSteps,
  restore,
  wcName,
} from "./shop"
import type {
  BoardTile,
  CatchUpItem,
  Change,
  Chat,
  ChatActionDef,
  ChatMessage,
  JobDraft,
  LogEntry,
  Operation,
  Part,
  Plan,
  ShopCard,
  ShopData,
  Source,
  WidgetSpec,
} from "./types"

export type Tab = "board" | "needs" | "activity" | "context"

type State = {
  data: ShopData
  tab: Tab
  tiles: BoardTile[]
  cards: ShopCard[]
  log: LogEntry[]
  plans: Record<string, Plan>
  forms: Record<string, JobDraft>
  chats: Chat[]
  activeChatId: string
  activeForm: Record<string, string | undefined> // chatId → live form
  catchUp: { items: CatchUpItem[]; dismissed: boolean; lastHere: string }
  paletteOpen: boolean
  /** "add" opens the menu on the blocks you can add to the board. */
  paletteMode: "all" | "add"
  answering: string | null // chat id with an answer in progress
  highlightCardId?: string
  /** A step the chat is pointing at; the board Gantt selects and reveals it. */
  focusOp: { opId: string; reveal: boolean } | null
  /** A person Load by person is pointing at; the board Gantt picks out their bars. */
  focusPerson: string | null
  setFocusPerson: (id: string | null) => void
  setFocusOp: (opId?: string, reveal?: boolean) => void
  /** A pending plan drawn on the board's Gantt (moved steps ghost their old place). */
  previewPlanId: string | null
  /** Chat shown beside the work area; null = the screen's default (open when wide). */
  chatOpen: boolean | null
  setChatOpen: (open: boolean) => void
  setPreviewPlan: (id: string | null) => void
  expanded: Record<string, boolean>
  toggleExpanded: (cardId: string) => void
  memory: {
    id: string
    text: string
    badge: "Learned" | "Told you"
    date: string
  }[]

  setTab: (t: Tab) => void
  setPaletteOpen: (o: boolean, mode?: "all" | "add") => void
  send: (text: string, via?: ChatMessage["via"]) => void
  runAction: (chatId: string, msgId: string, actionId: string) => void
  undo: (logId: string) => void
  addTile: (spec: WidgetSpec) => void
  removeTile: (id: string) => void
  updateTile: (id: string, spec: WidgetSpec) => void
  toggleTileWidth: (id: string) => void
  cardAction: (cardId: string, index: number) => void
  openCatchUpItem: (item: CatchUpItem) => void
  dismissCatchUp: () => void
  newChat: () => void
  selectChat: (id: string) => void
  deleteChat: (id: string) => void
  clearContext: () => void
  updateForm: (id: string, patch: Partial<JobDraft>) => void
  checkCapacity: (formId: string) => void
  discardForm: (formId: string) => void
  recheckErp: () => void
  stop: () => void
  /** Apply a Gantt drop preview (a person's click: runs at once, with Undo). Returns the Activity id. */
  applyMove: (title: string, changes: Change[], action: string) => string
}

const now = () => Date.now()
const clock = () => new Date().toTimeString().slice(0, 8)
const tile = (spec: WidgetSpec): BoardTile => ({
  id: newId("tile"),
  spec,
  width: "full",
  updatedAt: now(),
})

/* ───────────────────────── Initial state ───────────────────────── */

function buildInitial() {
  const data = seedData()
  const plans: Record<string, Plan> = {}
  const forms: Record<string, JobDraft> = {}
  const cards = seedCards(data)
  const activeForm: Record<string, string | undefined> = {}

  const converse = (
    chatId: string,
    title: string,
    turns: string[],
    minutesAgo: number
  ): Chat => {
    const messages: ChatMessage[] = []
    let t = now() - minutesAgo * 60_000
    for (const q of turns) {
      messages.push({
        id: newId("m"),
        role: "user",
        parts: [{ kind: "text", text: q }],
        time: t,
      })
      const r = respond(
        { data, cards, forms, activeFormId: activeForm[chatId] },
        q
      )
      r.plans?.forEach((p) => (plans[p.id] = p))
      r.forms?.forEach((f) => (forms[f.id] = f))
      if (r.activeFormId !== undefined)
        activeForm[chatId] = r.activeFormId ?? undefined
      messages.push({
        id: newId("m"),
        role: "assistant",
        parts: r.parts,
        time: (t += 20_000),
      })
    }
    return { id: chatId, title, messages, updatedAt: t }
  }

  const jobChat = converse(
    "chat-job",
    "Add a new job",
    ["Add a new job", "Test job", "Test customer, 12 dec, laser cut, 4 h"],
    95
  )
  const sickChat = converse(
    "chat-aroha",
    "Aroha Sick Until End of Week",
    ["Aroha is sick till the end of the week"],
    3
  )

  // A new visit opens with the assistant catching you up, as the latest message in
  // the chat you left off in. It scrolls away like any other answer.
  if (seedCatchUp().length) {
    const t = Date.now()
    sickChat.messages.push({
      id: newId("m"),
      role: "assistant",
      parts: [{ kind: "catchUp" }],
      time: t,
    })
    sickChat.updatedAt = t
  }

  return {
    data,
    plans,
    forms,
    cards,
    chats: [sickChat, jobChat],
    activeChatId: sickChat.id,
    activeForm,
  }
}

const initial = buildInitial()

/* ───────────────────────── Store ───────────────────────── */

export const useShop = create<State>((set, get) => {
  /** Apply changes to the shop data, write an Activity entry and return its id. */
  const commit = (
    changes: Change[],
    entry: { source: Source; command: string; summary: string; cardId?: string }
  ): string => {
    const { data, patch } = applyChanges(get().data, changes)
    const id = newId("log")
    const log: LogEntry = {
      id,
      status: "ok",
      ms: 40 + Math.round(Math.random() * 200),
      time: clock(),
      undo: patch,
      ...entry,
    }
    set((s) => ({
      data,
      log: [log, ...s.log],
      tiles: s.tiles.map((t) => ({ ...t, updatedAt: now() })),
    }))
    return id
  }

  const pushMessage = (chatId: string, msg: ChatMessage) =>
    set((s) => ({
      chats: s.chats.map((c) =>
        c.id === chatId
          ? { ...c, messages: [...c.messages, msg], updatedAt: now() }
          : c
      ),
    }))

  const replaceMessage = (
    chatId: string,
    msgId: string,
    msg: Partial<ChatMessage>
  ) =>
    set((s) => ({
      chats: s.chats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, ...msg } : m
              ),
            }
          : c
      ),
    }))

  const markActionUsed = (chatId: string, msgId: string, actionId: string) =>
    set((s) => ({
      chats: s.chats.map((c) =>
        c.id !== chatId
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id !== msgId
                  ? m
                  : {
                      ...m,
                      parts: m.parts.map((p) =>
                        p.kind === "actions"
                          ? {
                              ...p,
                              actions: p.actions.map((a) =>
                                a.id === actionId ? { ...a, used: true } : a
                              ),
                            }
                          : p
                      ),
                    }
              ),
            }
      ),
    }))

  /** Simulate the assistant thinking, then post its reply. */
  const answer = (
    chatId: string,
    produce: () => Reply | Part[],
    delay = 650
  ) => {
    const pendingId = newId("m")
    pushMessage(chatId, {
      id: pendingId,
      role: "assistant",
      parts: [],
      time: now(),
      pending: true,
    })
    set({ answering: chatId })
    setTimeout(() => {
      if (get().answering !== chatId) return
      const out = produce()
      const r: Reply = Array.isArray(out) ? { parts: out } : out
      set((s) => ({
        plans: {
          ...s.plans,
          ...Object.fromEntries((r.plans ?? []).map((p) => [p.id, p])),
        },
        forms: {
          ...s.forms,
          ...Object.fromEntries((r.forms ?? []).map((f) => [f.id, f])),
        },
        activeForm:
          r.activeFormId !== undefined
            ? { ...s.activeForm, [chatId]: r.activeFormId ?? undefined }
            : s.activeForm,
        chats: s.chats.map((c) =>
          c.id === chatId &&
          r.title &&
          (c.title === "New chat" ||
            !c.messages.some(
              (m) => m.role === "assistant" && !m.pending && m.id !== pendingId
            ))
            ? { ...c, title: r.title }
            : c
        ),
        answering: null,
      }))
      if (r.addTile) {
        get().addTile(r.addTile)
      }
      replaceMessage(chatId, pendingId, {
        parts: r.parts,
        pending: false,
        time: now(),
      })
    }, delay)
  }

  return {
    ...initial,
    tab: "board",
    tiles: [
      tile({ type: "kpis", range: "thisWeek" }),
      tile({
        type: "load",
        groupBy: "person",
        range: "thisWeek",
        show: "free",
        showIdle: false,
      }),
      tile({ type: "gantt", groupBy: "job", range: "twoWeeks" }),
    ],
    log: seedLog(),
    catchUp: { items: seedCatchUp(), dismissed: false, lastHere: "14 h ago" },
    paletteOpen: false,
    paletteMode: "all",
    focusOp: null,
    focusPerson: null,
    setFocusPerson: (focusPerson) => set({ focusPerson }),
    setFocusOp: (opId, reveal = false) =>
      set({ focusOp: opId ? { opId, reveal } : null }),
    previewPlanId: null,
    chatOpen: null,
    setChatOpen: (chatOpen) => set({ chatOpen }),
    setPreviewPlan: (previewPlanId) => set({ previewPlanId }),
    answering: null,
    expanded: {},
    toggleExpanded: (id) =>
      set((s) => ({ expanded: { ...s.expanded, [id]: !s.expanded[id] } })),
    memory: [
      {
        id: "mem1",
        text: "You approved cover plans proposed in chat",
        badge: "Learned",
        date: "3 Dec",
      },
      {
        id: "mem2",
        text: "My default range is this week",
        badge: "Told you",
        date: "1 Dec",
      },
    ],

    setTab: (tab) => set({ tab }),
    setPaletteOpen: (paletteOpen, mode = "all") =>
      set(paletteOpen ? { paletteOpen, paletteMode: mode } : { paletteOpen }),

    send: (text, via) => {
      const t = text.trim()
      if (!t) return
      let chatId = get().activeChatId
      if (!get().chats.find((c) => c.id === chatId)) {
        get().newChat()
        chatId = get().activeChatId
      }
      const chat = get().chats.find((c) => c.id === chatId)!
      if (chat.title === "New chat") {
        set((s) => ({
          chats: s.chats.map((c) =>
            c.id === chatId
              ? { ...c, title: t.length > 48 ? `${t.slice(0, 48)}…` : t }
              : c
          ),
        }))
      }
      pushMessage(chatId, {
        id: newId("m"),
        role: "user",
        via,
        parts: [{ kind: "text", text: t }],
        time: now(),
      })
      answer(chatId, () => {
        const s = get()
        return respond(
          {
            data: s.data,
            cards: s.cards,
            forms: s.forms,
            activeFormId: s.activeForm[chatId],
          },
          t
        )
      })
    },

    runAction: (chatId, msgId, actionId) => {
      const msg = get()
        .chats.find((c) => c.id === chatId)
        ?.messages.find((m) => m.id === msgId)
      const act = msg?.parts
        .flatMap((p) => (p.kind === "actions" ? p.actions : []))
        .find((a) => a.id === actionId)
      if (!act) return
      if (act.used) {
        toast.error("That button was already used")
        return
      }
      markActionUsed(chatId, msgId, actionId)
      const run = act.run
      // Apply and Cancel answer the same question: once one is chosen, both are spent.
      if (run.kind === "applyPlan" || run.kind === "cancelPlan")
        for (const p of msg?.parts ?? [])
          if (p.kind === "actions")
            for (const a of p.actions)
              if (a.id !== actionId) markActionUsed(chatId, msgId, a.id)
      pushMessage(chatId, {
        id: newId("m"),
        role: "user",
        via: "button",
        parts: [{ kind: "text", text: act.label }],
        time: now(),
      })

      if (run.kind === "ask") {
        answer(chatId, () => {
          const s = get()
          return respond(
            {
              data: s.data,
              cards: s.cards,
              forms: s.forms,
              activeFormId: s.activeForm[chatId],
            },
            run.text
          )
        })
        return
      }
      if (run.kind === "applyPlan") {
        const plan = get().plans[run.planId]
        const logId = commit(plan.changes, {
          source: "chat",
          command: "plan.apply",
          summary: plan.title,
        })
        set((s) => ({
          plans: {
            ...s.plans,
            [plan.id]: { ...plan, status: "applied", logId },
          },
        }))
        answer(
          chatId,
          () => [
            { kind: "text", text: `Done: ${plan.title}.` },
            { kind: "actions", actions: [undoAction(logId)] },
          ],
          400
        )
        return
      }
      if (run.kind === "cancelPlan") {
        const plan = get().plans[run.planId]
        if (plan)
          set((s) => ({
            plans: { ...s.plans, [plan.id]: { ...plan, status: "cancelled" } },
          }))
        answer(
          chatId,
          () => [{ kind: "text", text: "Cancelled. Nothing was changed." }],
          300
        )
        return
      }
      if (run.kind === "undo") {
        get().undo(run.logId)
        answer(
          chatId,
          () => [
            { kind: "text", text: "Undone: every record is back as it was." },
          ],
          300
        )
        return
      }
      if (run.kind === "openForm") {
        const form = get().forms[run.formId]
        set((s) => ({ activeForm: { ...s.activeForm, [chatId]: run.formId } }))
        answer(chatId, () => [
          {
            kind: "text",
            text: missingFields(form).length
              ? `Which customer is it for? (also missing: ${
                  missingFields(form)
                    .filter((f) => f !== "customer")
                    .join(", ") || "nothing else"
                })`
              : "Everything I need is here. Check capacity and create it?",
          },
          { kind: "jobForm", formId: run.formId },
        ])
        return
      }
      if (run.kind === "createJob") {
        const form = get().forms[run.formId]
        const s = get()
        const jobId = String(
          Math.max(...Object.keys(s.data.jobs).map((k) => parseInt(k))) + 1
        )
        const steps = form.steps.map((x) => ({ ...x }))
        placeSteps(s.data, steps, form.name, form.due as string)
        const ops: Operation[] = steps.map((st, i) => ({
          id: `${jobId}-${i + 1}`,
          jobId,
          name: wcName(s.data, st.station),
          station: st.station,
          personId: st.placed?.personId,
          hours: Number(st.hours),
          bookings: st.placed
            ? [{ day: st.placed.from, hours: Number(st.hours) }]
            : [],
          actual: 0,
          budget: Number(st.hours),
          state: "not_started",
          after: st.after.map(
            (a) => `${jobId}-${steps.findIndex((x) => x.id === a) + 1}`
          ),
        }))
        const title = `Create ${form.name} and book ${ops.length} step(s)`
        const logId = commit(
          [
            {
              kind: "createJob",
              job: {
                id: jobId,
                customer: form.customer,
                due: form.due as string,
                priority: form.priority,
                name: form.name,
              },
              ops,
            },
          ],
          { source: "chat", command: "job.create", summary: title }
        )
        toast.success(`Job ${jobId} created in ${ERP_NAME}`)
        answer(
          chatId,
          () => [
            {
              kind: "text",
              text: `Done: ${title}. It's Job ${jobId} for ${form.customer}, due ${fmtDay(form.due as string)}.`,
            },
            {
              kind: "widget",
              spec: {
                type: "gantt",
                groupBy: "job",
                range: "twoWeeks",
                jobIds: [jobId],
                title: `Job ${jobId} (${form.customer}) on the plan`,
              },
            },
            { kind: "actions", actions: [undoAction(logId)] },
          ],
          500
        )
      }
    },

    undo: (logId) => {
      const entry = get().log.find((l) => l.id === logId)
      if (!entry?.undo) return
      if (entry.status === "undone") {
        toast("Already undone.")
        return
      }
      set((s) => ({
        data: restore(s.data, entry.undo!),
        log: s.log.map((l) =>
          l.id === logId ? { ...l, status: "undone" } : l
        ),
        cards: s.cards.map((c) =>
          c.handled?.logId === logId ? { ...c, handled: undefined } : c
        ),
        plans: Object.fromEntries(
          Object.entries(s.plans).map(([k, p]) => [
            k,
            p.logId === logId
              ? { ...p, status: "pending", logId: undefined }
              : p,
          ])
        ),
      }))
    },

    addTile: (spec) => {
      set((s) => ({ tiles: [...s.tiles, tile(spec)], tab: "board" }))
      toast.success("Added to your board")
    },
    removeTile: (id) =>
      set((s) => ({ tiles: s.tiles.filter((t) => t.id !== id) })),
    updateTile: (id, spec) =>
      set((s) => ({
        tiles: s.tiles.map((t) =>
          t.id === id ? { ...t, spec, updatedAt: now() } : t
        ),
      })),
    toggleTileWidth: (id) =>
      set((s) => ({
        tiles: s.tiles.map((t) =>
          t.id === id
            ? { ...t, width: t.width === "full" ? "half" : "full" }
            : t
        ),
      })),

    cardAction: (cardId, index) => {
      const card = get().cards.find((c) => c.id === cardId)
      const a = card?.actions[index]
      if (!card || !a) return
      if (a.pending) {
        toast(a.pending)
        return
      }
      const resolve = (what: string, logId?: string) =>
        set((s) => ({
          cards: s.cards.map((c) =>
            c.id === cardId ? { ...c, handled: { what, logId } } : c
          ),
        }))
      if (a.dismiss) {
        resolve(a.label === "Reject" ? "Rejected" : "Dismissed")
        return
      }
      if (a.simulated) {
        const logId = commit([], {
          source: "click",
          command: "card.act",
          summary: a.simulated,
          cardId,
        })
        resolve(a.simulated, logId)
        toast.success(a.simulated, {
          duration: 10_000,
          action: { label: "Undo", onClick: () => get().undo(logId) },
        })
        return
      }
      if (a.changes) {
        const logId = commit(a.changes, {
          source: "click",
          command: "card.act",
          summary: a.label,
          cardId,
        })
        resolve(a.label, logId)
        toast.success(a.label, {
          description: a.effect,
          duration: 10_000,
          action: { label: "Undo", onClick: () => get().undo(logId) },
        })
      }
    },

    openCatchUpItem: (item) => {
      const card = get().cards.find((c) => c.id === item.cardId)
      if (!card) {
        toast("That card is no longer listed")
        return
      }
      set((s) => ({
        tab: "needs",
        highlightCardId: card.id,
        expanded: { ...s.expanded, [card.id]: true },
      }))
      setTimeout(() => set({ highlightCardId: undefined }), 3000)
    },
    dismissCatchUp: () =>
      set((s) => ({ catchUp: { ...s.catchUp, dismissed: true } })),

    newChat: () => {
      const id = newId("chat")
      set((s) => ({
        chats: [
          { id, title: "New chat", messages: [], updatedAt: now() },
          ...s.chats,
        ].slice(0, 10),
        activeChatId: id,
      }))
    },
    selectChat: (id) => set({ activeChatId: id }),
    deleteChat: (id) =>
      set((s) => {
        const chats = s.chats.filter((c) => c.id !== id)
        return {
          chats,
          activeChatId:
            s.activeChatId === id ? (chats[0]?.id ?? "") : s.activeChatId,
        }
      }),
    clearContext: () => {
      const chatId = get().activeChatId
      pushMessage(chatId, {
        id: newId("m"),
        role: "divider",
        parts: [],
        time: now(),
      })
      set((s) => ({ activeForm: { ...s.activeForm, [chatId]: undefined } }))
    },

    updateForm: (id, patch) =>
      set((s) => ({
        forms: { ...s.forms, [id]: { ...s.forms[id], ...patch } },
      })),

    checkCapacity: (formId) => {
      const chatId = get().activeChatId
      const form = get().forms[formId]
      const miss = missingFields(form)
      pushMessage(chatId, {
        id: newId("m"),
        role: "user",
        via: "button",
        parts: [{ kind: "text", text: "Check capacity & create" }],
        time: now(),
      })
      if (miss.length) {
        answer(chatId, () => [
          { kind: "text", text: `I still need the ${miss.join(", ")}.` },
        ])
        return
      }
      const steps = form.steps.map((x) => ({ ...x }))
      const fit = placeSteps(get().data, steps, form.name, form.due as string)
      fit.basis = `${steps.length} step(s) as given`
      set((s) => ({
        forms: {
          ...s.forms,
          [formId]: {
            ...form,
            steps,
            status: fit.feasible ? "submitted" : "open",
          },
        },
      }))
      answer(
        chatId,
        () => {
          if (!fit.feasible) {
            return [
              {
                kind: "text",
                text: `No: ${form.name} (${fit.hours} h) can't finish before ${fmtDay(fit.due)}. ${fit.reason} Change the due date?`,
              },
              { kind: "fit", fit },
            ]
          }
          return [
            {
              kind: "text",
              text: `Yes. ${form.name} (${fit.hours} h) fits if it starts ${fmtDay(fit.start!)}: it finishes ${fmtDay(fit.finish!)}, ${fit.spare} working day(s) before ${fmtDay(fit.due)}.`,
            },
            { kind: "fit", fit },
            {
              kind: "actions",
              actions: [
                {
                  id: newId("act"),
                  label: `Create ${form.name} for ${form.customer}`,
                  primary: true,
                  effect: `Creates the job in ${ERP_NAME} and books ${steps.length} step(s) · customer ${form.customer} · ${form.priority[0].toUpperCase()}${form.priority.slice(1)}`,
                  run: { kind: "createJob", formId },
                },
              ],
            },
          ]
        },
        900
      )
    },

    discardForm: (formId) => {
      const chatId = get().activeChatId
      set((s) => ({
        forms: {
          ...s.forms,
          [formId]: { ...s.forms[formId], status: "cancelled" },
        },
        activeForm: { ...s.activeForm, [chatId]: undefined },
      }))
      answer(
        chatId,
        () => [{ kind: "text", text: "Discarded the draft." }],
        250
      )
    },

    applyMove: (title, changes, action) => {
      const logId = commit(changes, {
        source: "click",
        command: "gantt.move",
        summary: title,
      })
      // Drops are recorded in a fixed chat named "Board changes" (brief §2.5),
      // without switching away from the chat the person is in.
      const id = "chat-board"
      if (!get().chats.some((c) => c.id === id)) {
        set((st) => ({
          chats: [
            ...st.chats,
            { id, title: "Board changes", messages: [], updatedAt: now() },
          ],
        }))
      }
      pushMessage(id, {
        id: newId("m"),
        role: "user",
        via: "button",
        parts: [{ kind: "text", text: action }],
        time: now(),
      })
      pushMessage(id, {
        id: newId("m"),
        role: "assistant",
        parts: [
          { kind: "text", text: `Done: ${title}.` },
          { kind: "actions", actions: [undoAction(logId)] },
        ],
        time: now(),
      })
      return logId
    },

    recheckErp: () => {
      set((s) => ({ tiles: s.tiles.map((t) => ({ ...t, updatedAt: now() })) }))
      toast.success(`Checked ${ERP_NAME}: nothing new`)
    },

    stop: () => {
      const chatId = get().answering
      if (!chatId) return
      set((s) => ({
        answering: null,
        chats: s.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.pending
                    ? {
                        ...m,
                        pending: false,
                        parts: [{ kind: "text", text: "Stopped by you." }],
                      }
                    : m
                ),
              }
            : c
        ),
      }))
    },
  }
})

function undoAction(logId: string): ChatActionDef {
  return {
    id: newId("act"),
    label: "Undo",
    effect: "Puts every record back",
    run: { kind: "undo", logId },
  }
}

export { personName, TODAY }
