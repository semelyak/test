---
name: calm-ops-ui-v2
description: The "Dusk" variant of the calm-ops-ui house style for operational product UI on shadcn/ui + Tailwind v4 — calm, borderless, data-dense screens (dashboards, planners, schedulers, AI-assistant panes) with one luminous signature moment: a dusk mesh card with grain and a dot-matrix hero number, cool slate neutrals, steel for data, 22px squircle cards, a faint dusk light on the canvas, bento stat blocks and hand-drawn-feeling micro-glyphs (stick bars, tick rulers, dot rows). Use this whenever building or restyling an ops screen that should feel premium and crafted rather than plain — "make it feel designed", "add a hero metric", "Ron Design / studio style", "mesh gradient card", "dot-matrix number", "dusk theme", "v2 look" — or whenever working on the redesign-v2 branch of a project that uses it.
---

# Calm Ops UI v2 — Dusk

v2 keeps everything that makes calm-ops-ui work for daily operational use, and adds one authored visual world on top: **Dusk**. The rule that holds it together: *exactly one thing on a screen glows; everything else stays quiet and borrows its palette from that thing.*

Built and proven on a shop-floor planning assistant (board of widgets + AI chat pane). Mode is still **Operate**: the person must find problems and act fast. The signature moment earns attention for the single most important number; it never decorates.

## How to use

1. Apply the base rules (section 1) — they're the calm-ops-ui core, repeated here so this skill stands alone.
2. Apply the Dusk layer (sections 2–6). Tokens and utilities: `references/dusk-tokens.css`. Signature card + dot-matrix digits: `references/signature-card.tsx`. Stat glyphs: `references/micro-glyphs.tsx`. Mechanics for sticky chrome, pinned grid columns, reorder, chat confirmation, catch-up message: `references/patterns.md`.
3. Verify (section 7).

## 1. Base rules (from calm-ops-ui)

- Surfaces separate by **value, not borders**: cards on a slightly darker canvas, whisper shadow `shadow-[0_1px_2px_rgb(0_0_0/0.03)]`, `dark:shadow-none`. Rule lines only at `foreground/[0.06]`.
- **Ink-relative tints** for any fill that must read on both white cards and grey sub-cards: rest `bg-foreground/[0.05]`, hover `/[0.04–0.08]`, data fill `/[0.1]`, empty outline `ring-1 ring-inset ring-foreground/[0.1]`. Never `bg-muted` on a muted surface.
- **Colour only where action is needed**, always paired with an icon or word. Over-capacity looks fullest (full red bar + ⚠ + "2.6 h over" in ink).
- Labels state what a number is ("8 h free", "0.8 h left", "16.5 h to assign"); `tabular-nums`; rounded values everywhere incl. tooltips.
- Grids: totals column (sortable), different-kind rows pinned on top, label column pinned left + totals pinned right while days scroll.
- Tall widgets: sticky header (fixed height, padding inside) + sticky toolbar; scrolling body gets `isolate`.
- Chat: plans end in an outlined **Cancel / ⚡ Apply** panel; "while you were away" is an assistant message, not a pinned block; thread bottom padding ≥ its scroll fade.
- Focus rings, sentence aria-labels, motion ≤ 200ms transform/opacity only.

## 2. Palette: Dusk

Source colours (from the signature mesh): **ink** `#2A2F3A`, **steel** `#5C8FB8`, **amber** `#C98A4B`, **smoke** `#B9B4C8`, **deep** `#1E3D5A`.

- Neutrals lean **cool slate** (hue ≈ 262–265): canvas `oklch(0.972 0.005 265)`, card `oklch(0.996 0.002 265)`, foreground `oklch(0.24 0.018 262)`, muted-fg `oklch(0.52 0.02 262)`.
- **Primary is the card's ink** (`oklch(0.31 0.02 262)`), so buttons and the hero belong to the same family.
- **Steel is the data colour**: scheduled Gantt bars, load fills, selection (`::selection` steel 28%). **Green now means done/positive only** — not "scheduled".
- Status is warmer and softer than stock: ok `#2f9a6e`, warning `#c2802f`, bad `#d5463b` (dark: `#45b488`, `#dda15e`, `#f06a5f`).
- The canvas gets a faint **dusk light from the top**: two radial gradients (steel 13%, amber 9%), `background-attachment: fixed`. Felt, not seen.

Keep the whole Dusk block in one place in the CSS with a note that deleting it returns to base neutrals — it makes the theme reversible.

## 3. The signature moment (one per screen)

The single most important number (e.g. "jobs that will miss their date") gets a **Dusk mesh card**:

- `rounded-[22px] bg-[#2A2F3A] p-5 text-white min-h-[188px]`, `isolate overflow-hidden`.
- Mesh = 4 blurred blobs (`blur-[44–50px]`): steel top-right, amber centre-right, smoke bottom-right, deep bottom-left. **Blobs cluster top-right; bottom-left stays calm for the text.** Grain overlay (`grain opacity-[0.22] mix-blend-overlay`).
- Two-tone headline in white: `text-white/60` lead-in + `font-medium` subject ("Jobs that **will miss their date**").
- Hero value as a **5×7 dot-matrix numeral** (SVG circles; unlit dots at 13% so it reads as a real matrix). Lights up once, column by column (420ms, strong ease-out, staggered ~9ms; none under reduced motion).
- A **dot-row micro-glyph** beside it: one dot per item, filled for the ones that count.
- White round arrow button top-right when it opens something; nudges up-right on hover; card `active:scale-[0.99]`.
- Everything around it stays neutral. A second glowing element kills the effect — even tiny ones like an avatar.

The **brand mark** (32px, `rounded-[10px]`) and the **assistant avatar** are plain Dusk ink (`bg-(--dusk-ink) text-white`, `dark:ring-1 ring-white/10`), not mini meshes: a glowing chip in the corner would compete with the hero. The `dusk-mesh` utility stays available if a second, larger moment is ever justified.

## 4. Shape and layout

- **22px radius** (`rounded-[22px]`) on board cards, inbox and the chat sheet; sub-cards `rounded-2xl`; small marks `rounded-[10px]`.
- **Bento, never nested cards**: the hero block's header ("Shop · this week") sits **bare on the canvas**; below it the mesh card and a matching white stats card sit side by side (`grid gap-3 @[640px]:grid-cols-[minmax(272px,4fr)_8fr]`). A card inside a card is always wrong.
- Two-tone inline widget headers: `<title in ink, medium> · <scope in muted>`, `items-center`, sticky variant height 60px (`h-15`).

## 5. Quiet stats and micro-glyphs

Secondary numbers next to the hero stay calm but get a tiny drawn glyph so the row feels authored, echoing the hero's dot row:

- **Stick bars** — thin rounded 3px bars on a baseline, one per day; the problem day in `bg-warning`, the rest `bg-foreground/20`. For "overloaded days".
- **Tick ruler** — even 1px ticks, every 4th taller. For values that are calm at zero ("over budget: 0").
- Stat layout: dot + label (13px muted) → value `font-heading text-[32px] leading-9 font-medium tracking-tight tabular` (red only when bad and non-zero; zero values `text-muted-foreground/60`) → glyph → hint (12px muted). Whole stat is a button that asks the assistant about it.

## 6. Typography

Inter Variable for UI, Geist Variable for headings (`font-heading`), Geist Mono for code. Headings tight (`tracking-tight`), balanced; numerals tabular. Hierarchy by weight and tone (ink vs muted), not by size jumps.

## 7. Verify

Same bounded loop as calm-ops-ui: run the preview, check structure with DOM/computed styles first, exercise interactions, then one screenshot pass board + chat in **light and dark** (Dusk has its own dark values — check the mesh card and steel fills in both). Specifically confirm: only one element glows; steel (not green) on scheduled items; no nested cards; dot-matrix animation is off under reduced motion; ink-relative tints still visible on grey chat cards.

## Choosing between calm-ops-ui and v2

- **calm-ops-ui**: pure, neutral zinc, no signature moment — when the product should disappear behind the data or the brand is unknown.
- **calm-ops-ui-v2 (Dusk)**: when the screen deserves one crafted, memorable moment and a cohesive palette — demos, flagship dashboards, client-facing tools.
