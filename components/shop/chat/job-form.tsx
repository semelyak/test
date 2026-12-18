"use client"

import {
  IconArrowDown,
  IconArrowUp,
  IconBookmarkPlus,
  IconCalendarCheck,
  IconCheck,
  IconPlus,
  IconX,
} from "@tabler/icons-react"
import { useMemo } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { DatePicker } from "@/components/shop/date-picker"
import { missingFields } from "@/lib/assistant"
import { addDays, fmtDay, startOfWeek, TODAY } from "@/lib/dates"
import { customers, ERP_NAME } from "@/lib/seed"
import { newId, personName, placeSteps } from "@/lib/shop"
import { useShop } from "@/lib/store"
import type { DraftStep, JobDraft, Priority } from "@/lib/types"
import { cn } from "@/lib/utils"

const chip =
  "inline-flex h-7 items-center gap-1 rounded-full border bg-background px-2.5 text-xs transition-colors hover:bg-foreground/[0.05] data-[on=true]:border-primary data-[on=true]:bg-primary data-[on=true]:text-primary-foreground"

function FieldBox({
  label,
  required,
  filled,
  missing,
  first,
  children,
}: {
  label: string
  required?: boolean
  filled?: boolean
  missing?: boolean
  first?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-[10px] p-2",
        missing && "bg-primary/5 ring-1 ring-primary/30",
        missing && first && "ring-2 ring-primary/60"
      )}
    >
      <span className="flex items-center gap-1 text-xs font-medium">
        {label}
        {required && <span className="text-destructive">*</span>}
        {filled && (
          <IconCheck className="size-3.5 text-ok" aria-label="filled" />
        )}
      </span>
      {children}
    </div>
  )
}

export function JobForm({ formId, live }: { formId: string; live: boolean }) {
  const form = useShop((s) => s.forms[formId])
  const data = useShop((s) => s.data)
  const { updateForm, checkCapacity, discardForm } = useShop.getState()

  const preview = useMemo(() => {
    if (!form || !form.steps.length) return undefined
    const steps = form.steps.map((x) => ({ ...x }))
    placeSteps(
      data,
      steps,
      form.name,
      (form.due as string) || addDays(TODAY, 14)
    )
    return steps
  }, [form, data])

  if (!form) return null
  if (!live) {
    return (
      <div className="rounded-xl bg-background px-3 py-2 text-sm text-muted-foreground dark:bg-background/50">
        Job form · continued below
      </div>
    )
  }

  const closed = form.status !== "open"
  const miss = missingFields(form)
  const firstMissing = miss[0]
  const set = (patch: Partial<JobDraft>) => updateForm(formId, patch)
  const setStep = (id: string, patch: Partial<DraftStep>) =>
    set({
      steps: form.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    })
  const move = (i: number, d: number) => {
    const steps = [...form.steps]
    const [s] = steps.splice(i, 1)
    steps.splice(i + d, 0, s)
    set({ steps })
  }
  const remove = (id: string) => {
    const gone = form.steps.find((s) => s.id === id)!
    set({
      steps: form.steps
        .filter((s) => s.id !== id)
        .map((s) =>
          s.after.includes(id)
            ? {
                ...s,
                after: [...s.after.filter((a) => a !== id), ...gone.after],
              }
            : s
        ),
    })
  }
  const total = form.steps.reduce((s, x) => s + (Number(x.hours) || 0), 0)
  const earliest = preview?.reduce<string | undefined>(
    (m, s) => (s.placed && (!m || s.placed.to > m) ? s.placed.to : m),
    undefined
  )
  const dueChips: [string, string][] = [
    ...(earliest ? [[earliest, "earliest possible"] as [string, string]] : []),
    [addDays(startOfWeek(TODAY), 11), "end of next week"],
    [addDays(TODAY, 14), "in 2 weeks"],
  ]
  const custChips = customers
    .filter(
      (c) =>
        c.toLowerCase().includes(form.customer.toLowerCase()) ||
        !form.customer ||
        true
    )
    .slice(0, 6)
  const knownCustomer = customers.some(
    (c) => c.toLowerCase() === form.customer.toLowerCase()
  )

  return (
    <fieldset
      disabled={closed}
      className={cn(
        "flex flex-col gap-1 rounded-xl bg-background p-3 dark:bg-background/50",
        closed && "opacity-70"
      )}
    >
      <div className="mb-1 flex items-center gap-2">
        <legend className="flex-1 font-semibold">
          New job{form.name ? ` · ${form.name}` : ""}
        </legend>
        {closed ? (
          <Badge variant="secondary">{form.status}</Badge>
        ) : miss.length ? (
          <Badge variant="outline">{miss.length} to go</Badge>
        ) : (
          <Badge>ready</Badge>
        )}
      </div>

      <FieldBox
        label="Job name"
        required
        filled={!!form.name}
        missing={!form.name}
        first={firstMissing === "name"}
      >
        <Input
          defaultValue={form.name}
          placeholder="e.g. Hale kitchen"
          onBlur={(e) => set({ name: e.target.value.trim() })}
          onKeyDown={(e) =>
            e.key === "Enter" && set({ name: e.currentTarget.value.trim() })
          }
        />
      </FieldBox>

      <FieldBox
        label="Customer"
        required
        filled={!!form.customer}
        missing={!form.customer}
        first={firstMissing === "customer"}
      >
        <Input
          key={form.customer}
          defaultValue={form.customer}
          placeholder={`Search ${ERP_NAME} customers`}
          onBlur={(e) => set({ customer: e.target.value.trim() })}
          onKeyDown={(e) =>
            e.key === "Enter" && set({ customer: e.currentTarget.value.trim() })
          }
        />
        <div className="flex flex-wrap gap-1.5">
          {custChips.map((c) => (
            <button
              key={c}
              type="button"
              className={chip}
              data-on={form.customer === c}
              onClick={() => set({ customer: c })}
            >
              {c}
            </button>
          ))}
        </div>
        {form.customer && !knownCustomer && (
          <p className="text-xs text-muted-foreground">
            Not an {ERP_NAME.split(".")[0]} customer yet; the job will go to the
            first customer in this prototype
          </p>
        )}
      </FieldBox>

      <FieldBox
        label="Required by"
        required
        filled={!!form.due}
        missing={!form.due}
        first={firstMissing === "due date"}
      >
        <DatePicker
          value={form.due}
          onChange={(due) => set({ due })}
          placeholder="Pick a due date"
        />
        <div className="flex flex-wrap gap-1.5">
          {dueChips.map(([d, hint]) => (
            <button
              key={hint}
              type="button"
              className={chip}
              data-on={form.due === d}
              onClick={() => set({ due: d })}
            >
              {fmtDay(d)} <span className="opacity-70">· {hint}</span>
            </button>
          ))}
        </div>
      </FieldBox>

      <FieldBox label="Priority" filled>
        <ToggleGroup
          value={[form.priority]}
          onValueChange={(v: string[]) =>
            v[0] && set({ priority: v[0] as Priority })
          }
          className="gap-1.5"
        >
          {(["low", "medium", "high", "urgent"] as Priority[]).map((p) => (
            <ToggleGroupItem
              key={p}
              value={p}
              className="h-7 rounded-full! border px-2.5 text-xs capitalize data-pressed:bg-primary data-pressed:text-primary-foreground"
            >
              {p}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FieldBox>

      <FieldBox label="Notes">
        <Input
          defaultValue={form.notes}
          placeholder="optional"
          onBlur={(e) => set({ notes: e.target.value })}
        />
      </FieldBox>

      {/* Steps */}
      <div
        className={cn(
          "mt-1 flex flex-col gap-2 rounded-xl bg-card p-2.5",
          firstMissing === "steps" && "bg-primary/5 ring-2 ring-primary/60"
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted-foreground">Start from</span>
          <button
            type="button"
            className={chip}
            data-on={form.source === "closest"}
          >
            Closest past job <span className="opacity-70">· Job 81138</span>
          </button>
          <button
            type="button"
            className={chip}
            data-on={form.source === "empty"}
            onClick={() => set({ steps: [], source: "empty" })}
          >
            Start empty
          </button>
          <span className="flex-1" />
          <button
            type="button"
            className={chip}
            onClick={() => toast("Templates come in Phase 2.")}
          >
            <IconBookmarkPlus className="size-3" /> Save as template
          </button>
        </div>
        <div className="flex items-center gap-1 text-xs">
          <span className="font-medium">Steps</span>
          <span className="text-destructive">*</span>
          <span className="text-muted-foreground">
            {form.source === "message"
              ? " · read from your message"
              : form.source === "closest"
                ? " · like the closest past job"
                : ""}
          </span>
          <span className="flex-1" />
          <span className="font-medium tabular">Total {total} h</span>
        </div>

        {form.steps.map((s, i) => {
          const placed = preview?.find((p) => p.id === s.id)?.placed
          return (
            <div
              key={s.id}
              className="flex flex-col gap-1 rounded-md bg-foreground/[0.03] p-1.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="w-4 text-xs text-muted-foreground">
                  {i + 1}.
                </span>
                <Select
                  items={data.workCentres.map((w) => ({
                    value: w.id,
                    label: w.name,
                  }))}
                  value={s.station}
                  onValueChange={(station) =>
                    station && setStep(s.id, { station })
                  }
                >
                  <SelectTrigger
                    size="sm"
                    className="w-32 bg-background"
                    aria-label={`Station of step ${i + 1}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {data.workCentres.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Input
                  className="h-7 w-12 bg-background"
                  inputMode="decimal"
                  defaultValue={s.hours}
                  aria-label={`Hours of step ${i + 1}`}
                  onBlur={(e) =>
                    setStep(s.id, { hours: Number(e.target.value) || "" })
                  }
                />
                <span className="text-xs text-muted-foreground">h</span>
                <Select
                  items={[
                    {
                      value: "auto",
                      label: placed?.personId
                        ? `Auto: ${personName(data, placed.personId)}`
                        : "Auto (planner picks)",
                    },
                    ...data.people
                      .filter((p) => p.stations.includes(s.station))
                      .map((p) => ({ value: p.id, label: p.name })),
                  ]}
                  value={s.personId ?? "auto"}
                  onValueChange={(v) =>
                    setStep(s.id, {
                      personId: !v || v === "auto" ? undefined : v,
                    })
                  }
                >
                  <SelectTrigger
                    size="sm"
                    className="w-40 bg-background"
                    aria-label={`Person of step ${i + 1}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="auto">
                        {placed?.personId
                          ? `Auto: ${personName(data, placed.personId)}`
                          : "Auto (planner picks)"}
                      </SelectItem>
                      {data.people
                        .filter((p) => p.stations.includes(s.station))
                        .map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {placed && (
                  <span className="text-xs text-muted-foreground">
                    {placed.from === placed.to
                      ? fmtDay(placed.from)
                      : `${fmtDay(placed.from)} – ${fmtDay(placed.to)}`}
                  </span>
                )}
                <span className="flex-1" />
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move step ${i + 1} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <IconArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move step ${i + 1} down`}
                  disabled={i === form.steps.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <IconArrowDown />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove step ${i + 1}`}
                  onClick={() => remove(s.id)}
                >
                  <IconX />
                </Button>
              </div>
              {i > 0 && (
                <div className="flex flex-wrap items-center gap-1 pl-5 text-xs">
                  <span className="text-muted-foreground">After</span>
                  {form.steps
                    .filter((o) => o.id !== s.id)
                    .map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        className={cn(chip, "h-6")}
                        data-on={s.after.includes(o.id)}
                        onClick={() =>
                          setStep(s.id, {
                            after: s.after.includes(o.id)
                              ? s.after.filter((a) => a !== o.id)
                              : [...s.after, o.id],
                          })
                        }
                      >
                        {form.steps.indexOf(o) + 1}.{" "}
                        {data.workCentres.find((w) => w.id === o.station)?.name}
                      </button>
                    ))}
                  <button
                    type="button"
                    className={cn(chip, "h-6")}
                    data-on={!s.after.length}
                    onClick={() => setStep(s.id, { after: [] })}
                  >
                    none (in parallel)
                  </button>
                </div>
              )}
              {s.read && (
                <p className="pl-5 text-xs text-muted-foreground">{s.read}</p>
              )}
            </div>
          )
        })}

        <button
          type="button"
          className={cn(chip, "self-start")}
          onClick={() => {
            const prev = form.steps[form.steps.length - 1]
            set({
              steps: [
                ...form.steps,
                {
                  id: newId("step"),
                  station: "laser",
                  hours: "",
                  after: prev ? [prev.id] : [],
                },
              ],
            })
          }}
        >
          <IconPlus className="size-3" /> Add step
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={!!miss.length || closed}
          onClick={() => checkCapacity(formId)}
        >
          <IconCalendarCheck data-icon="inline-start" />
          Check capacity &amp; create
        </Button>
        <Button size="sm" variant="ghost" onClick={() => discardForm(formId)}>
          Discard
        </Button>
        {miss.length > 0 && (
          <span className="text-xs text-muted-foreground">
            Answer here, by voice, or tap a suggestion
          </span>
        )}
      </div>
    </fieldset>
  )
}
