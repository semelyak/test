# Patterns (copy-ready)

Tailwind v4 + shadcn (Base UI `render` props). Adapt names; keep the mechanics.

## Contents
1. Card / widget frame with two-tone header
2. Sticky widget header + toolbar
3. Grid with pinned label and totals columns
4. Capacity cell encoding
5. Row reorder by grip (axis-locked)
6. Chat confirmation panel (Cancel / Apply)
7. Catch-up as an assistant message
8. Chat thread bottom padding vs scroll fade

---

## 1. Card / widget frame with two-tone header

```tsx
<section className={cn("@container min-w-0",
  raised ? "rounded-2xl bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:shadow-none"
         : "rounded-xl bg-background p-4")}>
  <header className="mb-4 flex items-start gap-3">
    <h3 className="min-w-0 flex-1 truncate font-heading text-[15px] leading-5 tracking-tight">
      <span className="font-medium">{title}</span>
      {subtitle && <span className="text-muted-foreground"> · {subtitle}</span>}
    </h3>
    {meta && <span className="hidden shrink-0 text-xs text-muted-foreground/80 @[420px]:inline">{meta}</span>}
    {/* ⋯ menu: Button variant="ghost" size="icon-sm" */}
  </header>
  {children}
</section>
```

## 2. Sticky widget header + toolbar

Header carries the card's top padding inside itself and has a fixed height so the toolbar knows where to stop.

```tsx
// header (only for tall widgets on the board)
"sticky top-0 z-30 h-16 -mx-5 -mt-5 rounded-t-2xl bg-card px-5 pt-5"
// toolbar strip inside the widget
"sticky top-16 z-30 bg-card -mx-5 px-5 border-y border-foreground/[0.06] py-2"
// the scrolling body: contain its own z-indexes under the sticky chrome
<div className="isolate">…rows…</div>
```

If the header height must vary, measuring with ResizeObserver works in theory but a fixed height is simpler and was more reliable in practice.

## 3. Grid with pinned label and totals columns

```tsx
const PIN_L = "sticky left-0 z-10 bg-(--grid-bg) shadow-[6px_0_0_var(--grid-bg)] group-data-[more-left]/lg:shadow-[6px_0_0_var(--grid-bg),14px_0_12px_-10px_rgb(0_0_0/0.16)]"
const PIN_R = "sticky right-0 z-10 bg-(--grid-bg) pl-2 shadow-[-6px_0_0_var(--grid-bg)] group-data-[more-right]/lg:shadow-[-6px_0_0_var(--grid-bg),-14px_0_12px_-10px_rgb(0_0_0/0.16)]"

function useScrollEdges() {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  useEffect(() => {
    const el = ref.current; if (!el) return
    const measure = () => {
      const left = el.scrollLeft > 1
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setEdges(e => e.left === left && e.right === right ? e : { left, right })
    }
    measure()
    const ro = new ResizeObserver(measure); ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    el.addEventListener("scroll", measure, { passive: true })
    return () => { ro.disconnect(); el.removeEventListener("scroll", measure) }
  }, [])
  return { ref, edges }
}

<div ref={ref} data-more-left={edges.left || undefined} data-more-right={edges.right || undefined}
     className="group/lg overflow-x-auto overscroll-x-contain"
     style={{ "--grid-bg": onBoard ? "var(--card)" : "var(--background)" } as React.CSSProperties}>
  <div className="grid gap-1.5"
       style={{ gridTemplateColumns: `minmax(96px,max-content) repeat(${n}, minmax(84px,1fr)) minmax(76px,auto)` }}>
    {/* label cells get PIN_L, totals cells get PIN_R */}
  </div>
</div>
```

Gotchas: no negative margins inside the pinned column (they extend scrollWidth and make the pin jump at the end). `--grid-bg` must match the surface the grid sits on.

## 4. Capacity cell encoding

State → look (all ink-relative so it works on white and grey):

| State | Cell | Fill bar | Label |
| --- | --- | --- | --- |
| free (0 booked) | transparent, `ring-1 ring-inset ring-foreground/[0.1]`, muted text | none | "8 h free" |
| part (< 85%) | `bg-foreground/[0.05]`, ink text | `bg-foreground/[0.1]` width = booked/cap | "4 h free" |
| tight (≥ 85%) | same | `bg-warning/35` | **"0.8 h left"** / **"Full"** |
| over | same | `bg-bad/20` full width | ⚠ (red icon) **"2.6 h over"** in ink |
| off (away) | outline, muted | none | "Off" (weekend: blank) |
| no capacity (unassigned) | `bg-warning/15` chip | none | "4.8 h" |

Totals cell: bold "28.8 h free" + 1px-high bar (`bg-foreground/30`, amber when ≥ 85%) or "⚠ 2.6 h over".

## 5. Row reorder by grip (axis-locked)

```ts
const gripDown = (e: React.PointerEvent, id: string) => {
  if (e.button !== 0) return
  const sx = e.clientX, sy = e.clientY
  const onMove = (ev: PointerEvent) => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy
    if (Math.hypot(dx, dy) <= 4) return
    off()
    if (canMoveInTime && Math.abs(dx) > Math.abs(dy)) startTimeDrag(e, id)
    else startRowDrag(sy, id)
  }
  const off = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", off) }
  window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", off)
}
```

startRowDrag: measure `[data-row-key]` offsetTop/offsetHeight once; dy = pointer delta + scroller scroll delta; target index = count of other rows whose midpoint is above the held row's midpoint. Render: held row `translateY(dy)` + `relative z-10 rounded-lg shadow-[0_8px_24px_-8px_rgb(0_0_0/0.25)]`; rows between from/to `translateY(±h)` with `transition-transform duration-200 ease-out motion-reduce:transition-none`. Autoscroll the pane within 48px of its edges (below sticky bars). Set `document.body.style.cursor/userSelect` inside a nested function (React compiler lint). Grip button: `aria-keyshortcuts="ArrowUp ArrowDown"`, ↑/↓ calls moveRow.

## 6. Chat confirmation panel (Cancel / Apply)

```tsx
<div role="group" aria-label="Confirm plan"
     className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl p-3 pl-4 ring-1 ring-inset ring-foreground/15">
  <div className="min-w-0 flex-1 basis-56">
    <p className="text-sm font-medium">Apply {n} change{n === 1 ? "" : "s"}?</p>
    <p className="mt-0.5 text-[13px] leading-5 text-pretty text-muted-foreground">{detail}</p>
  </div>
  <div className="ml-auto flex gap-2">
    <Button variant="ghost" onClick={onCancel} className="active:scale-[0.97]">Cancel</Button>
    <Button onClick={onApply} className="active:scale-[0.97]"><IconBolt data-icon="inline-start" />Apply</Button>
  </div>
</div>
// settled: <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><IconCheck className="size-4 text-ok" /> Applied</p>
```

Store: choosing either marks every action in that message used; cancel sets plan status `cancelled` and replies "Cancelled. Nothing was changed."

## 7. Catch-up as an assistant message

- Add a part kind (`{ kind: "catchUp" }`) rendered from store data; append it as the latest assistant message of the chat the user left off in when a new visit starts.
- `scrollAnchor` = user messages OR messages containing the catch-up part.
- Copy: "**Welcome back.** {one-sentence summary} <muted>Last here 14 h ago.</muted>" then a `bg-background` list of item buttons, "Show N more".
- Rows: `@container/cu` + `grid grid-cols-[1fr_auto] @[440px]/cu:grid-cols-[6rem_1fr_auto]`; narrow puts the text first and "label · time" under it.

## 8. Chat thread bottom padding vs scroll fade

If the scroller masks its bottom edge (e.g. `scroll-fade-b` ≈ 40px), the "jump to latest" button may already be hidden while the fade still covers the last item. Pad the content: `pt-4 pb-12`.
