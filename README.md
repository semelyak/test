# Shop Assistant — Balio prototype

A Next.js + shadcn/ui recreation of the client's "Shop Assistant" main screen,
built from the brief in [`docs/ux-main-screen-brief-candidate.md`](docs/ux-main-screen-brief-candidate.md)
and the screenshots in [`docs/screenshots`](docs/screenshots).

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. The theme follows the OS (press `d` to toggle while developing).

## Phases

- **Phase 1 (this branch): faithful recreation.** Header, the Board / Needs you / Activity / Context tabs,
  the KPI, Load and Gantt widgets, the chat with plan cards, fit cards and the new-job form,
  the ⌘K palette and toasts. Everything runs on mock data in the browser; a scripted assistant
  answers the brief's example questions (no AI model, no ERP).
- **Later phases:** drag and drop (dnd-kit), job sheet, materials, job graph, jobs board, staff by station,
  voice, then UI/UX improvements on their own branches.

## Where things live

| Path | What |
|---|---|
| `app/globals.css` | Design tokens from spec §12 (colours, radii, fonts, patterns). Restyle here. |
| `lib/seed.ts`, `lib/seed-ui.ts` | Mock shop data, cards, activity, catch-up |
| `lib/shop.ts` | Selectors (load, KPIs, Gantt rows), changes and undo, cover plans, a tiny scheduler |
| `lib/assistant.ts` | The scripted assistant (intent matching → sentence + widgets + actions) |
| `lib/store.ts` | Zustand store: tabs, board, cards, chats, plans, forms, activity |
| `components/shop/` | The screen: shell, work pane, Needs you, widgets, chat |
| `components/ui/` | shadcn components (unchanged) |
