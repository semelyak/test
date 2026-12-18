---
name: calm-ops-ui
description: House design principles for calm, data-dense operational product UI (dashboards, planners, schedulers, admin tools, AI-assistant side panels) built with shadcn/ui + Tailwind v4. Covers surfaces separated by value instead of borders, zinc neutrals, colour spent only where action is needed, ink-relative tints that read on any surface, two-tone widget headers, sticky widget toolbars, heatmap/grid encoding with pinned label and total columns, Gantt/row reordering, chat confirmation panels (Cancel/Apply), catch-up as an assistant message, contrast and keyboard checks, and a bounded browser verification loop, plus a one-surface variant (no cards, one frame for data blocks, docked collapsible assistant linked to the board). Use this whenever building, restyling, polishing or reviewing a dashboard, board of widgets, scheduling/capacity grid, Gantt, assistant chat pane or any "ops" screen with shadcn, even if the user only says "make this look better", "improve this block", "add a widget" or "redesign the chat".
---

# Calm Ops UI

Principles distilled from a real redesign of a shop-floor planning assistant (board of widgets + AI chat pane). They exist so the next operational UI starts from decisions already made, instead of rediscovering them through screenshots and corrections.

The product type this fits: people use it every day, under time pressure, to spot problems and act on them. That is **Operate** mode: scanability and trust beat expression. Brand lives in precise details, not decoration.

## How to use this skill

1. Read the screen's job first: what does the person need to find or decide in under 3 seconds? Every choice below serves that.
2. Apply the principles below while building. For exact class strings and code, open `references/patterns.md` (sticky headers, pinned grid columns, confirmation panel, reorder gesture, catch-up message). For the zinc token block, copy `references/tokens.css`.
3. Verify with the loop at the end. Do not skip it: half the fixes in the original project came from looking at the real render.

## 1. Surfaces: separate by value, not borders

- One cool neutral canvas (`--background` = zinc-100 `oklch(0.967 0.001 286.375)`), white cards on it (`--card`). Cards separate by lightness and a whisper of shadow, not by outlines: `rounded-2xl bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] dark:shadow-none`.
- Use shadcn **zinc** neutrals, not warm greys. A warm canvas next to pure-grey text and borders reads muddy; the whole neutral set should share one hue.
- Nested surfaces step the other way: inside a white sheet (e.g. the chat pane), sub-cards use `bg-background` (the canvas tone). Never three greys deep.
- Rule lines only where structure needs them, at `foreground/[0.06]`. Prefer space over lines.

Why: borders everywhere create visual noise that competes with the data. Value steps give hierarchy for free and survive dark mode.

## 2. Ink-relative tints, never `bg-muted` on grey

`bg-muted` (≈ zinc-100) vanishes on a zinc-100 canvas or a grey sub-card. Fills that must read on *any* surface use translucent ink instead:

| Purpose | Class |
| --- | --- |
| Resting pill / cell | `bg-foreground/[0.05]` (dark `/[0.08]`) |
| Hover | `hover:bg-foreground/[0.04]`–`[0.08]` |
| Neutral data fill (booked, progress) | `bg-foreground/[0.1]` (dark `/[0.14]`) |
| Outline-only "empty" cell | `ring-1 ring-inset ring-foreground/[0.1]` |
| Track behind a bar | `bg-foreground/[0.1]` |
| Segmented-control track | `bg-foreground/[0.05]` with the active item `bg-card` + tiny shadow |

Why: the same widget renders on the white board and inside grey chat cards. Relative tints keep the same contrast step on both, in light and dark.

## 3. Colour is spent only where someone must act

- Default state is neutral. Green is **not** "booked/busy"; booked time is neutral ink.
- Amber = nearly full / needs attention soon. Red = over / broken / past due. Green only for genuinely positive status (applied, feasible).
- Never rely on hue alone: pair colour with an icon (⚠), a word ("left", "over", "Full", "Off") or weight. Amber vs green at 20–25% alpha is near-identical for colour-blind users.
- Overloaded states must look *most* full, not empty: a full-width red bar plus icon and amount ("2.6 h over"), never `fill = 0`.
- Status text on tints: red text on a red tint fails contrast. Put the amount in `text-foreground` and let the icon carry the red.
- Coloured `border-left/right` accents above 1px are a cliché; use fill, icon or weight.

## 4. Typography and headers

- Widget headers are **two-tone and inline**: title in ink + medium, scope in muted after a dot: `Load by person · this week`. One line, truncate. No stacked subtitle eating 20px.
- Labels say what the number *is*: "8 h free", "0.8 h left", "16.5 h to assign" — not "+8 h" (reads like a delta).
- `tabular-nums` on every number column. Round display values (`Math.round(h*10)/10`) everywhere, including tooltips and aria-labels — raw floats leak ("2.6000000001 h").
- Pluralise properly ("Apply 5 changes?"), never "change(s)" in UI copy.

## 5. Grids and heatmaps (capacity, load, schedules)

- Lead with the question the grid answers ("who's free?") and make that state the quietest-but-legible default, partly-used cells clearer, problems loudest. A wall of identical cells hides the answer.
- Add a **totals column** (Week/Total) with the number that answers the question, sortable (most free first). Label it "Total" when the window isn't a standard week.
- Rows that are a different *kind* of thing (e.g. "Unassigned" work, not a person) get pinned to the top with a divider, their own chip style and a total ("16.5 h to assign"); don't draw them on another scale that looks identical.
- When columns can overflow, **pin the label column left and the totals column right**; only the days scroll. Pinned cells paint the surface over the grid gap and cast a soft edge shadow only while content is hidden on that side. See `references/patterns.md`.
- Away/closed days say "Off"; weekends can be blank. Tentative/firm horizons: hatch pattern + header note.

## 6. Long widgets: sticky chrome

- Tall widgets (Gantt, long tables) pin their header and toolbar under the app's tab bar while the body scrolls. Header `sticky top-0 z-30 bg-card` with the card's top padding moved inside it and a **fixed height**, toolbar `sticky top-<header-height>`.
- Give the scrolling body `isolate` so its own z-indexes (labels, markers, bars) slide *under* the sticky chrome while popovers that live outside it still float above.
- Remove duplicate controls: if the toolbar already picks the period, drop "Range" from the widget's ⋯ menu.

## 7. Direct manipulation (drag)

- One grip, axis-locked by the first ~4px: vertical reorders rows, horizontal moves in time. Show the held row lifted (shadow, `z-10`), others gliding aside (`transition-transform 200ms ease-out`, off under reduced motion). Escape cancels; dropping in place cancels.
- Keyboard parity: ↑/↓ on the focused grip moves the row and keeps focus; announce "Moved X to row 3 of 9" via a live region.
- Persist user order per grouping in the widget spec; new rows append at the end.
- Touch keeps long-press for the primary gesture; don't fight scroll.

## 8. Assistant chat pane

- A plan that changes data ends in a **confirmation panel**, not a heavy filled block: outlined (`ring-1 ring-inset ring-foreground/15`), heading "Apply N changes?", one muted detail line, then **Cancel** (ghost) and **⚡ Apply** (primary) on the right, `active:scale-[0.97]`. Choosing one spends both; the panel collapses to a one-line record ("✓ Applied" / "Cancelled · nothing changed") and the plan card's status follows. Don't repeat the plan title the card above already shows.
- "While you were away" digests are **an assistant message** ("Welcome back. … Last here 14 h ago."), not a block pinned above every chat. It scrolls away like any answer; make it a scroll anchor so a returning visitor lands on it. Rows stack (text first, label · time under) when the column is narrow — use a container query.
- The thread's scroll container fades its bottom edge: give the content bottom padding ≥ the fade height (e.g. `pb-12` for a 40px fade) so the last answer is never washed out.
- Widgets inside chat render on grey sub-cards → rule 2 is mandatory there.

## 9. States, a11y, motion

- Every interactive cell/button: visible `focus-visible:ring-2 ring-ring/50`, hover, disabled; aria-labels as full sentences ("Aroha Ngata, Tue 8 Dec: 7.2 of 8 hours booked, 0.8 h free").
- Muted text sits on white or the canvas at full `text-muted-foreground`; `/70` opacity on grey fails 4.5:1.
- Motion: only for state change and feedback, ≤ 200ms, ease-out, transform/opacity only, nothing on keyboard-repeated actions.
- Check `cn()`/tailwind-merge ordering: a later `bg-*` silently overrides an earlier state colour (e.g. a weekend grey hiding an overload red).

## 10. One-surface variant (when the page should read as a document)

An alternative to cards-on-canvas, used when the board is a workspace beside an assistant. Pick one per product; don't mix.

- **One surface.** Page background = card = white (dark: one tone). Blocks are set apart by space (≈40px) and a stronger title (17px), not rules or cards.
- **One frame for every data block.** KPIs, grids, Gantt and lists sit in the same frame: `overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10`. Tiles inside a frame use the concentric radius (frame 12px − 6px inset = `rounded-md`) and a light `bg-foreground/[0.035]` fill. Never three container styles on one screen.
- **Title, then ⋯.** The block menu sits right after the title (`Title · scope ⋯`), not at the far right. Component-level settings (e.g. a Gantt's display/behaviour/style) fold into that menu as submenus and are saved on the tile, not in a separate Settings button.
- **Pinned totals beside names.** In capacity grids the answer ("28.8 h free") sits right after the name, both pinned left; the days scroll beside them.
- **Quick filters live in dead header corners** (the cell above the names, the tree header's second row): no fill, icon in the chevron/label gutter so text aligns with the column below, Escape clears, a no-match message offers "Clear the filter".
- **Assistant docked full height**, split from the work area by one hairline that doubles as the resize grip; the work area's top bar spans only the work area and its bottom rule lines up with the chat header's. Default ~410px. Collapsible (⌘J + a header button) into a floating Ask bar that sends straight into the chat and badges "N plans waiting"; narrow screens start collapsed.
- **Answers without cards.** No avatar; an answer's parts are split by hairlines; a plan lists "Checked before answering" (derived from the plan, never invented), then its changes with an icon each, then a full-width Not now / Apply pair. Hover reveals a quiet row: time · Reply · Copy · 👍 · 👎 · Regenerate.
- **Chat and board point at each other.** Hovering a plan line selects that step on the board's Gantt (opening its group); clicking jumps to its date and scrolls it into view. "Preview on the board" draws the pending plan there, with moved steps ghosting their old place and a "Previewing a plan · Stop" chip.
- **Add block lives in the side margin.** A plus-only circle in the wide left padding, label sliding out on hover/focus (`grid-template-columns 0fr→1fr` + opacity, strong ease-out); below `lg` it moves into the Ask bar as a "+".
- **Phones:** the top bar must fit 375px — tabs scroll sideways (no scrollbar), secondary buttons drop into ⌘K, side padding 20px.

## Verification loop (bounded)

1. Run the app in the browser preview; reload after edits.
2. Inspect with text tools first (DOM, computed styles, element rects): stickiness, scroll edges, order after drag, focus.
3. Exercise the real interaction with dispatched pointer/keyboard events when the user is also clicking in the tab.
4. One batched screenshot pass covering board + chat, light + dark (emulate `colorScheme`, then reset). Fix everything found in one batch, confirm once, stop.
5. Background tabs may not measure layout (width 0) — front the tab before judging a missing render.
6. Run any design detector available (e.g. impeccable `detect.mjs`) once at the end.

## When the project has multiple design branches

Make the change on one, verify, commit, then port: copy identical files directly; otherwise `git cherry-pick` and resolve conflicts by keeping the target branch's own look while applying the new behaviour. Re-verify on the target before committing.
