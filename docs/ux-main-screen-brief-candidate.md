---
title: "Shop Assistant: main screen UI/UX specification"
document: UX specification
scope: "The main screen: header, tabs, board, chat and voice, catch-up, chats, Needs you, plan and proposal cards, widgets, composed views, direct interaction, states, accessibility, wording and the visual layer"
status: final
---

# Shop Assistant: main screen UI/UX specification

## How to read this specification

This is the UI/UX specification of the main screen of **Shop Assistant**, an assistant for a small manufacturing shop. It defines the screen's regions, every widget, how people interact with them, the states they can be in and the words they use. Section 12 defines th
e visual layer: wireframes, colours, type, sizes, shapes, icons and motion.

- Text in "quotes" is the exact copy on screen.
- `{braces}` are filled from the shop's data, never written by the assistant.
- **Bold** names a button or control.
- Each widget is specified by purpose, contents, controls, clicks, states and wording.

**Contents**
- Key flows (A morning check · B a late material · C a new job and a fit check · D rearranging the plan)
- §0 Who has to click before a change is written
- §1 Screen layout: regions, widths, header, tabs, command palette, toasts
- §2 Chat and voice
- §3 Catch-up and chats
- §4 Needs you: cards and proposals
- §5 Board, and the shared rules for values
- §6 Widgets: 6.1 Load · 6.2 Gantt · 6.3 KPIs · 6.4 Jobs · 6.5 Jobs board · 6.6 People · 6.7 Operations · 6.8 Staff by station · 6.9 Attention · 6.10 Activity · 6.11 Fit · 6.12 Proposal · 6.13 Plan · 6.14 Facts · 6.15 Job card · 6.16 Job sheet · 6.17 Job creation · 6.18 Materials · 6.19 Job graph
- §7 Views the assistant composes
- §8 Direct interaction (drags and clicks)
- §9 States · §10 Accessibility · §11 Wording rules · §12 Visual specification

### The product in one paragraph

A manufacturing shop runs its jobs (customer orders), operations (the steps of a job, each done at a work centre such as Laser Cut or Assembly, by a person, on a day) and materials in an existing business system (called **the ERP** below). Shop Assistant sits on top of the ERP. It shows the shop's state in widgets, raises problems as cards, and lets planners ask questions and make changes by chat or voice. An AI assistant answers in short sentences plus widgets. Who has to click before a change is written depends on what the change touches and who asked for it (§0).

### Words used in this document

| Word | Meaning |
|---|---|
| Job | A customer order, with a number (e.g. Job 4430), a customer and a due date. |
| Operation (op), step | One piece of work on a job, at a work centre, with hours, a person and a booked day. |
| Work centre, station | A place or machine where operations are done; it has a daily capacity in hours. |
| Material line | Something a job needs: Needed (not ordered), Ordered (with an arrival date, ETA) or Received. |
| Widget | A small view of shop data: a chart, table, list or card. The same widget appears on the board, in chat answers and inside cards. |
| Board | The widgets a person has pinned, shown every time they open the app. |
| Card / event | A problem the shop raises, e.g. "Job 4430 can't start Thursday". |
| Needs you | The inbox of open cards and pending proposals. |
| Proposal | A change that is shown with its effect and written only after a person confirms it. |
| Assistant | The AI in the chat, and the same AI working in the background on the shop's cards. |
| Connected agent | Another program (a bot) that works with the shop through the app; it can only propose. |
| Plan | A set of changes with their impact (what moves, which jobs end late, extra load), previewed before it is applied. |
| Visit | One stretch of the app being open, visible and connected. |
| Firm horizon | The next two weeks. Days after that are "tentative". |
| BOM (bill of materials) | The structure of a product: its sub-assemblies, steps and the materials each one uses. |
| Composed view | A view the assistant builds on request from fixed building blocks, when no ready-made widget fits. |
| Scheduler | The part of the app that places steps on days and people. On screen it is called "the planner" ("Auto (planner picks)", "picked by the planner"). In this document "planner" means the person. |

### People and their goals

- **A planner or owner asks a fit question by voice:** "Can we fit 40 hours before 18 December?" The answer ("Yes. … fits if it starts Tue 8 Dec …") comes with a fit card and a placement Gantt. One tap opens the job-creation card (§6.17).
- **The shop raises a problem and the person acts in one click.** Example: "Job 4430: Boards holds Laser Cut past its due date", offering **Move Laser Cut to {date}**, **Move Job 4430 to start {date}** and **Put Laser Cut on hold**.
- **An operation runs over budget.** Example: "Edging on Job 4411 is over budget" ("3.1 h used of 2 h (55% over)"), with **Notify the owner**, **Put on hold** and **Dismiss**.
- **Someone is away.** "Lee is off sick tomorrow and Thursday" gives a plan that covers their work (§2.4).
- **Coming back to the app**, the person sees what changed since their last visit.
- **Principle:** the assistant is proactive. Chat is one way in, not the home screen.

## Key flows

Each flow lists its steps in order, with the section that specifies each step.

**A. Morning check.** Starts when the planner opens the app after time away; done when they know what changed and have acted on, or put off, what needs them.
1. Opening the app after more than 30 minutes starts a new visit. The catch-up card "While you were away" sits at the top of the chat pane, with a one-sentence summary when there are 3 or more changes (§3.1).
2. Opening a catch-up item jumps to its card, proposal or Activity entry (§3.1). **Dismiss** removes the catch-up card for this visit.
3. The **Needs you** tab shows the count of open cards (§1.4). Cards are grouped Critical, Warnings, For information, each as a compact row with its first action (§4.2).
4. Expanding a card shows its detail, the primary action's effect, a recommended plan if there is one, its widget and the other buttons (§4.2, §4.3).
5. Acting: a one-record change runs at once with Undo; a change to several records shows a plan card whose Apply confirms it (§0, §4.3, §4.5). Undo stays available in a 10-second toast (§4.6).
6. Putting off: **Dismiss**, where the card offers it (§4.1, §4.2 button limit).
- **Not the happy path:** an action that fails puts the card back and shows a toast (§4.3); a card whose condition no longer holds resolves itself (§4.1).

**B. A late material.** Starts when a supplier's delivery date slips and a job will miss its due date; done when the planner understands the impact, chose a plan, and it is applied or deliberately left.
1. A critical card "Job {job}: {material} holds {step} past its due date" appears in Needs you, with the job's Gantt and its materials (§4.1).
2. The Gantt shows the material's arrival and the late step (§6.2); waits are worded the same everywhere (§5.3).
3. The card offers fixed moves, or a recommended plan with its effect (§4.3); a plan card is applied with its Apply (§4.5).
4. When no plan can save the due date, the card says so and offers **Update {material} ETA** or **Order {material} (set ETA)**, then the plans under "Or plan around it" (§4.4).
5. Updating the arrival date in the materials list previews any date it moves, with Apply (§6.18). A material line can also be moved to another step in the job graph (§6.19).
- **Not the happy path:** "No plan gets there" with **Apply anyway** buttons (§4.3); an arrival date in the past blocks Confirm (§4.5, §6.18).

**C. A new job and a fit check.** Starts when a customer asks "can you fit 40 hours before the 18th?"; done when the job exists with its steps and is booked, or the planner knows why it can't be.
1. The planner asks by voice or text (§2.6, §2.4). The answer is a fit card with a placement Gantt (§6.11).
2. **Create {name} from these steps** opens the job-creation card (§6.17). Missing fields are asked one at a time and can be answered on the card, by chat or by voice.
3. **Check capacity & create** places the steps. If they fit, the answer offers **Create {name} for {customer}**, which creates and books the job at once, with Undo (§6.17).
4. The new job appears on the board's widgets and in its job sheet (§6.16).
- **Not the happy path:** it doesn't fit, with **Make it due {day}** (§6.17); a person not qualified for a station is refused (§6.17); a failed create (§6.17).

**D. Rearranging the plan.** Starts when the planner wants to move work on the timeline or change priorities; done when the move is previewed and applied, or cancelled, with no surprises.
1. On the Gantt, a bar or a whole job (by its grip) is dragged with the mouse, by touch or with the keyboard (§6.2, §8.1, §8.2).
2. The drop opens a preview under the widget: what moves, why, the finish line and side effects, then **Apply** / **Cancel** (§8.3). Nothing is written before Apply.
3. On the jobs board, a card dragged to another priority band changes its priority at once, with Undo (§6.5).
4. A job's steps are reordered or edited on its job sheet and applied together (§6.16).
5. Who has to confirm what is set by §0.
- **Not the happy path:** refused drops and their reasons, "Something changed since: here is the new plan" (§8.3); out-of-date widgets can't be dragged (§9.4).

---

## 0 Who has to click before a change is written

Every change, whether from a click, a drag, chat, voice, the assistant or a connected agent, follows one rule:

| What the change touches | A person's click | The assistant (chat answer or background) | A connected agent |
|---|---|---|---|
| Nothing (a question, a view) | runs | runs | runs |
| The person's own things (board layout, memory) | runs | runs | a proposal card in Needs you |
| One shop record (one step's day, person, priority, hold) | runs at once, with Undo beside it | a proposal, unless it qualifies to apply on its own (below) | a proposal card in Needs you |
| Several records, or a new job | a plan card first; its Apply is the confirmation | a proposal, unless it qualifies | a proposal card in Needs you |
| The app's own data (materials, templates) | runs | a proposal | a proposal card in Needs you |
| Outside the shop (notify, SMS) | runs, but is simulated: nothing leaves the app | a proposal | a proposal card in Needs you |

- **The assistant applies a plan on its own** only when it qualifies: it changes only the app's own board data, or its first-day changes stay inside the current Monday–Sunday week, and no job slips. It then tells the person "… Applied without asking because {why}; Undo puts it back." and leaves an "Applied: {plan title}" card (§4.3). A late-material plan is never applied on its own, and nor are new jobs; changes to a step's person, station or hours; added or removed steps; materials; templates; a person's working pattern or a job's product structure.
- A click on **Apply** under a preview is the confirmation of what the preview showed.
- **Confirm, Cancel, Undo and Dismiss** can only be done by a person.

---

## 1 Screen layout

### 1.1 Regions
- **Header** across the top.
- **Main area** below, in two panes:
  - **Left (work pane):** four tabs: **Board**, **Needs you**, **Activity** and **Context**.
  - **Right (chat pane):** the conversation with the assistant.
- A widget draws the same on the board, in chat answers and inside cards, but what it lets you do differs by place (§6 intro).
- The board, Needs you, the shop's cards and Activity are shared across every chat. No chat action clears them.

### 1.2 Widths
- From 1024 px wide, the two panes sit side by side: the work pane takes about 53 % of the width, the chat about 47 %.
- Below 1024 px the panes stack, work pane on top and chat below, and split the screen height evenly (at 820 × 900 each is 424 px). The chat header and composer stay on screen.
- On the board, a widget can be full width or half width. Half-width widgets sit two per row only from 1280 px; below that every widget is full width.
- The page itself should not scroll sideways at 390, 820, 1024 or 1440 px, and the chat's input should stay on screen. Wide widgets (timelines, grids) scroll inside their own box.
- Light and dark themes follow the operating system.

### 1.3 Header
From left to right:
- An app mark (a sparkle on a dark rounded square) and the title **"Shop Assistant"**, with a line under it: "Prototype · live on {the ERP's name} · {today}", where today is written as "2026-12-04".
- On the right, in this order:
  - **⌘K**: an outline button showing a command-key icon and "K", named "⌘K command menu". It opens the command palette (§1.5).
  - A refresh icon button, **Re-check ERP**, that pulls fresh data from the ERP now.

### 1.4 Work-pane tabs
- **Board**: the person's widgets (§5).
- **Needs you**: open cards and proposals (§4). Its icon (radio waves) is drawn in the bad colour, and the tab shows a count of open cards.
- **Activity**: the log of every change, newest first. Activity is a tab only; it can't be pinned and has no filter. Each row shows:
  - a source badge saying where the change came from (a click, voice, chat, the assistant, a connected agent or the shop's own events), as a short technical label; for a connected agent, its name
  - the change's technical name, in monospace
  - its status, how long it took, and the time as hh:mm:ss, without a date
  - a one-line summary, and for a proposal a result line "{status}: {result}"
  - **Undo** when the status is ok and the change can be undone; **Confirm / Cancel** on a change proposed in chat while it waits

  Empty: "No commands yet."
- **Context**: it appears once its data has loaded on the first click. From top to bottom:
  - a heading row naming the current chat, with **Delete chat** at its right (shown only when the chat has messages), then technical counts for the chat
  - **Focus (what "it", "that job", "same for next week" mean)**: raw "key: value" badges in monospace
  - **Memory — shared by all chats**: each fact with a "Learned" or "Told you" badge, a date and a Delete button. Learned facts read like "You approved {a kind of change} proposed in chat". Approving, dismissing or undoing a recommended plan writes such a fact, which ranks that kind of plan lower or higher next time; deleting the fact undoes that. Empty: "Nothing yet. Say "remember that my default range is next week", or approve, dismiss or undo a recommended plan."
  - **View gaps — views that could not be built**. Empty: "No view has been refused yet."
  - below these, technical diagnostics for the team (the chat's compacted history, traces of recent turns, where the data is stored), in monospace. They are outside the scope of this specification.
- While Board is open, the tab bar ends with **+ Add view**, which opens the palette.
- Arrow keys move focus between tabs; Enter, Space or a click selects one.
- Switching tabs tells the assistant what the person is looking at. It costs no AI call.

### 1.5 Command palette (⌘K)
- Opens with ⌘K / Ctrl+K or the header button. Placeholder: "Ask, add a view, or raise an event…". With no match: "Press Enter in the chat to ask anything."
- Groups:
  - **Ask** (picking one sends it to the chat): "Add a new job" · "Can we fit the Hale kitchen, 40 hours, before 12 Dec?" · "What needs me?" · "Add a widget for my staff allocated by station" · "Gantt for next week by work centre" · "Who's working?" · "What's due this week?"
  - **Add to board** (picking one adds it, shows the toast "Added to your board" and switches to the Board tab): KPIs this week · Load by work centre · this week · Load by person · this week · Gantt by job · 2 weeks · Gantt by work centre · next week · Who's working on what · Staff by station · this week · Jobs at risk · Jobs board · Unscheduled operations · Needs you (critical)
  - **Simulate an event (demo)**: Feed: ETA change · Missed clock-off · Quality issue from QA checklist. Picking one switches to Needs you, where the card appears.

### 1.6 Toasts and connection banner
- Toasts appear at the top right, 64 px from the top and 16 px from the right.
  - A proposal from a connected agent raises a toast with **Open**, which switches to the Needs you tab. New shop cards raise no toast.
  - An action taken on a Needs-you card raises an Undo toast that lasts 10 seconds. Other undoable changes offer Undo in the reply only.
  - Other toasts: "Added to your board"; "The reply was cut off."; "Couldn't show it; it may have just changed" (a catch-up item whose target never appeared).
  - **Errors are toasts.** Every failed request (a card action, Pin, Remove, delete chat, Refresh, Re-check ERP, a failed send) raises an error toast with the server's message; this includes a failed card action.
- If the live connection drops, a banner says "Reconnecting…" within about 7 seconds; it retries after 1, 2, 5 and 10 seconds. Once back, it shows "Back online" for 3 seconds, and the cards, the log and the board are fetched again. The banner overlays the panes and moves nothing. A failure on the very first load also shows the banner, not a toast.
- Error text is plain words; an error from the server is shown with the server's own message.

---

## 2 Chat and voice (right pane)

### 2.1 Anatomy
From top to bottom:
- **Chat header**: a title button with a chat icon (tooltip "Your chats"; it reads "New chat" until the chat has a saved message) that opens the chat list, then **Clear context** and **New chat** on the right.
- **Catch-up card** ("While you were away", §3.1).
- **Thread**.
- **Composer**: mic button, text field, read-aloud toggle (a speaker icon), **Stop** while an answer is being produced (tooltip "Stop the answer"), **Send** (disabled while the field is empty).

### 2.2 How answers look
- Each answer is one short sentence plus one or more widgets and suggested actions (buttons). Every number on screen comes from the shop's data, never invented by the AI.
- The person's message appears at once on the right in a bubble, at most 85 % of the width. A voice message shows a mic mark; a clicked button shows "▶ {button label}".
- The assistant's message has a small avatar, then the text, then widgets, then action buttons, stacked.
- Widgets in an answer go one per line, full width, in order, at any chat width.
- While working, it shows a spinner and "Thinking…", then each widget as it arrives, with one 112 px grey placeholder below them while more are coming, then the sentence. Job-creation cards stay hidden until the answer is finished. "Thinking…" never disappears before the answer shows.
- Answers may contain a **note**, as a warning (warning-colour rule) or a plain note (primary 40 % rule), and **tabs** to switch between several widgets.
- Examples of what the assistant answers:
  - "Can we fit X hours before {date}?"
  - "What's overloaded next week?"
  - "What needs attention?"
  - "Tell me about job N."
  - "Gantt of these" (refers to the jobs just listed). "These" and "them" mean the set just listed; with no list in the thread the assistant asks which.
- An overload answer lists only the overloaded station-days with the hours over, plus one **Fix** button that previews a rebalance.
- If the request is unclear ("Sam tomorrow"), the assistant asks one question and does nothing else.
- An unknown job number is refused, naming up to 3 close matches.
- One answer carries at most one plan and one Apply. Plan titles read like "Move {step} from {day} to {day}" or "Book {step} on {day}".
- Clicking a button in an answer runs exactly that action, with no AI call.
- If the AI is unavailable, typed questions get "Chat needs the model, and none is connected ({technical reason}). Buttons, the board and Needs you still work."
- Long multi-step answers that hit their limit show the widgets so far with "I ran out of time on that one; here is what I have." or "I ran out of steps on that one; here is what I have."

### 2.3 Composer, sending, retry, stop
- Placeholder: "Ask, or tell it to do something…". Enter sends.
- Sending, voice, example chips and palette questions all clear the draft.
- If sending fails, or the reply is cut off, the question stays dimmed with "Didn't go through · Retry" under it (a cut-off reply also raises the toast "The reply was cut off."). Retry sends the same question once and never clears what the person is typing.
- If the server restarted mid-answer: "Interrupted by a restart · Retry".
- **Stop** appears beside Send while an answer is being produced. It ends it with "Stopped by you." A change already sent still lands, and a plan from a stopped answer stays a proposal. Stop ends only the running answer: messages queued behind it still run, and an answer in another chat is untouched. Leaving a chat is not Stop.
- A failed message keeps its Retry when the person switches chats and back.
- The person can keep typing while an answer is being produced. The new message is either taken into account before the next step or answered next.
- Empty thread: "Ask by typing, or hold the mic and speak. ⌘K for everything else." in a dashed box, with seven example chips, the same as the palette's Ask group.

### 2.4 Typing a change
- Changes asked for in chat or by voice follow the rule in §0: most come back as a **proposal** card with Confirm (§4.5) or a plan with Apply; board layout and memory changes run at once; a plan that qualifies is applied on its own with Undo.
- A correction typed in chat ("no, Thursday") withdraws the older proposal and offers a new one.
- Steps typed in chat ("2 h CNC, then 3 h edging, then assembly 6 h") become rows of a new-job card. Each row quotes the phrase it came from.
- "Use the kitchen template" fills the rows from a saved template. An unknown name is refused, listing the template names.
- "Can we fit 40 h before 18 Dec?" gives a fit answer with proposed rows. Its button **Create {name} from these steps** opens the job-creation card and writes nothing yet.
- Material intake can take two turns: when an ordered line has no arrival date, the assistant asks for it (in its own words), and the next answer completes the same intake. An ordered line can't be confirmed without one ("Ordered needs an ETA").
- When the assistant could not read enough to save anything: "I didn't save anything. I have: {what it understood}. Say it in your own words and I'll read it back." With nothing usable: "I didn't save anything. Could you say it again with the details?".
- Typed dates ("tomorrow") are read in the person's time zone. The card shows how the assistant read them.
- Reading guards: what the assistant saves must come from the person's own last 3 typed messages in this chat since the last Clear context. Clearing context therefore changes what can be saved.

**Other things a planner can ask for**
- **Someone is away:** "Lee is off sick tomorrow and Thursday" gives a plan: the absence is recorded, each of their steps on those days goes to a qualified person with free hours, and only when nobody can cover are the hours moved after they are back (split across days). It lists every job that slips. An unknown name gets the closest names.
- **Weekend hours:** "make Sam available Saturdays 8 to 12 until 24 Dec" gives a proposal whose preview shows the hours and dates read. A change to someone's working pattern is never applied on its own. If a phrase can't be turned into a value ("until Christmas" with no date), the proposal says so and offers no Confirm.
- **Expedite a job:** plans its remaining work from the next working day as if nothing else were booked. The preview marks other work pushed over capacity and can't be applied while it overloads a day.
- **What if:** "what if these started on these days?" shows the impact (load, jobs that slip, bars pushed over capacity) and is never applied.
- A move can split a step across days (the smallest piece is 1 h). Undo puts a multi-day step back as one day; a step that had no date has no Undo.

### 2.5 Changes made on widgets appear in chat
A drop or a materials edit on a widget (§6) is recorded in a fixed chat named **"Board changes"**. The person's action appears as a labelled message ("Hinges (Job 4430): ETA Wed 16 Dec"), followed by the preview and Apply. On the job sheet, re-checks are silent; only Apply, Undo, priority and hold appear as labelled messages. Drops and Apply don't scroll the chat.

### 2.6 Voice
- **Mic:** hold to talk with mouse or touch, release to send. On the keyboard, Space or Enter toggles it on and off. Its name is "Talk"; its tooltip reads "Hold to talk, or press Space to start and stop".
- While listening it pulses and shows "Listening…", then the words heard so far in the text field, before they are sent.
- In a browser without speech recognition, the mic is disabled: "Speech recognition needs Chrome, Edge or Safari".
- Errors show in a strip above the composer (a press that ends with no words also gives "Didn't catch that"):
  - "Microphone blocked — allow it in the browser"
  - "Didn't catch that"
  - "No microphone found"
  - "Speech service unreachable"
  - "Voice stopped — try again"
- **Read aloud** toggle ("Read answers aloud") speaks answers.
- Voice changes follow the same rule as typed ones (§0).

---

## 3 Catch-up and chats

### 3.1 Catch-up card ("While you were away")
- Opening the app starts a **visit**. Coming back within 30 minutes continues it. After more than 30 minutes a new visit starts, with a catch-up of what changed since.
- The card sits at the top of the chat pane, above the thread. It stays there when the person switches chats.
- Heading: "While you were away · last here {time ago}", with **Dismiss** on the right. Each item is a row: a small outline label, the text cut to one line, and a clock time ("2:00 pm"). The list scrolls after 160 px.
- It lists what changed in the shop, oldest first, up to the newest 20. Labels: Applied, Auto-applied, Proposed, Undone, New card, Recommended, No floor fix.
- With 3 or more changes, a one-sentence summary written by the assistant sits on top; if it fails the assistant's checks, the card shows the items only. With nothing changed, or on the very first visit, there is no card.
- Questions, board and view changes and memory edits never appear in the catch-up; board changes are in Activity.
- Each item is a button. Opening one jumps to that card in Needs you (expanded and highlighted for 3 seconds), to the proposal (a "Proposed" item still waiting opens with Confirm / Dismiss; a settled one shows its result), or to the Activity entry (with Undo if it can still be undone). Opening an item does not close the card.
- If the target is gone: "That card is no longer listed" / "That entry is no longer listed".
- **Dismiss** removes the card for this visit.
- Opening the app in another browser ends the current visit.

### 3.2 Chats
- The title button opens the chat list: up to 10 chats, newest first, each with a title and how long ago its last message was ("just now", "N min ago", "N h ago"). The list is at most 288 px tall; rows are 40 px. A chat with an answer in progress shows a spinner named "Answering". Empty: "No chats yet. Ask something to start one."
- The list keeps 10 chats: an 11th replaces the chat with the oldest last message, never one with an answer in progress.
- **New chat** (tooltip "Start a new chat"): an empty thread with a fresh start for the assistant; the old chat stays in the list.
- **Clear context**: the messages stay visible, but the assistant starts fresh from here. A divider marks the point: "Context cleared · the assistant starts fresh from here". It is disabled while an answer is in progress (tooltip "Wait for the answer or press Stop") and on a new chat with no messages. Its tooltip otherwise: "The assistant forgets this chat so far; the messages stay".
- The title is written by the AI from the first question, or is the first 48 characters of it.
- Connected agents' conversations are not listed.
- Returning to a chat restores it. Old widgets and buttons whose data has changed since show **Out of date** (§9.4).
- Switching chats doesn't stop an answer in progress; it lands in its own chat.
- On opening the app, the last chat reopens if it had a message in the last 8 hours.
- **Deleting a chat** stops its answer in progress and drops its messages; memory, proposals and the log stay. It is possible in two places: a bin icon on each row of the chat list (named "Delete chat {title}"), which deletes at once, and **Delete chat** in the Context tab.

---

## 4 Needs you: cards and proposals

### 4.1 Card types
The shop raises these cards. Buttons are listed in order; the first is the primary action unless noted.

| Card | Severity | Title | Detail line | Buttons | Embedded widget |
|---|---|---|---|---|---|
| Job at risk | critical | "{job} will miss its date" | "Required by {due}, but {step} is scheduled {day}." | "Pull {step} forward to {day}" (only when that brings the job in) · "Flag as Urgent (dates do not change)" · "Tell the customer" (simulated). No Dismiss. | the job's Gantt, from today to the later of its due date and its last step's end |
| Late material | critical | "Job {job}: {material} holds {step} past its due date" | "{material} lets {step} start {date} at the earliest, so Job {job} finishes {date}; it is due {due}." When there is no room in the next 25 working days: "… at the earliest, so there is no room to place {step} in the next 25 working days; it is due {due}." | "Move {step} to {date}" · "Move Job {job} to start {date}" · "Put {step} on hold" · Dismiss (dropped when the button limit is reached, §4.2) | Gantt and Materials |
| Linked job slipped | critical | "{job} will miss its date waiting for Job {n}" | "Job B waits for Job A (A → B): required by {due}, now finishes {day}." | Dismiss only | a Gantt of both jobs, titled "Job A → Job B" |
| Quality issue | critical | "Quality issue on Job {job}: {summary}" | "Raised by {who}." | "Put the operation on hold" · "Add a job note" | the job's Gantt, two weeks |
| Overloaded | warning; critical when more than 50 % over capacity | "{work centre} is overloaded on {day}" | "{x} h booked against {c} h capacity ({o} h over)." | "Move work off {day} ({n} changes)" ("1 change" when one) · Dismiss | Load for 5 working days from that day |
| Over budget | warning; critical above 1.5 × budget | "{step} on {job} is over budget" | "{a} h used of {b} h ({n}% over)[ · {person} is on it]." | "Notify the owner" (simulated) · "Put on hold" · Dismiss | the job card |
| Missed clock-off | warning | "{person} didn't clock off yesterday" | "Still clocked on to {step} for Job {job} since {time}. Usual finish is {t}." | "Clock off at {t}" · "Ask {person} by SMS" (simulated) | |
| Customer change | warning | "{customer} asks to change Job {job}" | "{the request}" | "Check if {new date} still works" · "Flag as Urgent (dates do not change)" | a Gantt of the job from today to the new date |
| Connected agent's proposal | warning | "{agent} proposes: {title}" | "{effect}" | Approve · Reject | |
| Applied automatically | for information | "Applied: {plan title}" | "The assistant applied this without asking because {why}. Undo puts every record back." | Undo · Dismiss | |
| Job dispatched | for information | "Job {job} dispatched" | "Delivery docket {n}." | none | |

Cards are re-checked every 15 seconds. Five card types resolve themselves when their condition no longer holds ("No longer true in {ERP}"): job at risk, late material, linked job slipped, overloaded and over budget. The others stay until a person acts on them.

**Card lifecycle**
- One late-material card per late material line, so two late lines on one job give two cards. While any is open, no job-at-risk card is raised for that job.
- A dismissed card is not raised again. The one exception is a late-material card: it comes back if its line stops being late and later becomes late again.
- The demo event "Feed: ETA change" raises either a late-material card or, when the feed's date differs from one a person set, a feed-conflict proposal (§4.3).

### 4.2 Inbox layout
- Groups: **Critical**, **Warnings**, **For information**, each headed "{Label} · {n}" in 12 px semibold muted text.
- Each card shows as a compact row 46 px tall (a 32 px row plus 6 px padding and the border): severity icon, one-line title, the first action button, and an expand control named "Show more" / "Show less".
  - The first action is the primary one, filled, with ⚡. When no action is marked primary, the first non-Dismiss action takes its place in outline style with no ⚡.
- **Expanded card:** severity, title, the detail line ending "· {time}", the "nothing can save it" box if there is one (§4.4), the primary action's effect as its own line ("Move … to Mon, 7 Dec: 1 change(s) · no job slips"), a recommended plan card if there is one, the embedded widget, then the other buttons.
  - **Button limit:** the primary plus 2 more (3 when there is no primary); anything past that, Dismiss included, is not shown. The "nothing can save it" layout (§4.4) has no limit.
  - Only the primary button shows its effect on a second line; the others show it in their tooltip. A disabled button shows its reason as a tooltip.
- Below the open cards: **Recently handled · {n}**, at most 8. Handled cards are 62 px tall, dimmed to 70 %, and show "✓ {what was done}". They can still be expanded to show their detail, without buttons.
- Empty: "Nothing needs you right now."
- Needs you can also be pinned to the board as a compact widget.

### 4.3 Acting on a card
- A click on a card's action follows §0: a one-record change runs at once with Undo; a change to several records shows a plan card whose Apply confirms it.
- While running, the button shows a spinner. On success the card resolves and widgets refresh. Undo appears in a reply and in a 10-second toast.
- A card counts as handled only when something actually changed. Undo reopens it, except for an approved connected-agent proposal.
- On failure the card goes back to how it was and the error shows as a toast (§1.6).
- **Recommended plan:** for overloaded, job-at-risk, linked-job and late-material cards, the assistant works out up to 3 alternative plans and puts the best on the card as "{plan title} · recommended", e.g. "Put Powder Coating on hold · recommended", with a plan card titled "Recommended: {title}". The card's own fixed buttons stay as a fallback. When no plan meets the goal, the card shows a "No plan gets there" note and the closest plans as outline buttons "Apply anyway: {plan title} ({what is still late})", with nothing primary.
- **When the assistant can't help:** with no model connected, or once its hourly spending cap is reached, recommendations still come from the scheduler's rules; only the assistant's pick for a late-material card is missing, and that card falls back to the "nothing can save it" layout when no plan meets the due date. A withdrawn recommendation brings the fixed buttons back. A fixed button that makes the same change as the recommendation is removed once the recommendation is shown.
- Some plans are applied automatically under §0. They leave an info card "Applied: {plan title}" with Undo and Dismiss, and the original card resolves with "Applied by the assistant: {title}. {reason}". A late-material plan is never applied automatically.
- **Proposals from connected AI agents** (bots working with the shop) raise a toast with **Open** and a card with **Approve / Reject**. A view a bot wants to pin to the board waits for approval first.
- **Supplier feed conflict:** if a supplier's date differs from one a person set: "Feed says Boards ETA Mon 14 Dec; you set Fri 11 Dec", with **Take the feed's** / **Keep mine**.

### 4.4 Late-material card when nothing can save the due date
When no plan can bring the job in by its due date, the card shows:
- **Headline:** "Nothing on the floor can bring this in by its due date ({due}): {material} arrives {date}." If the line isn't ordered: "… {material} is not ordered yet; the plan assumes it by {date}."
- **Primary button:** **Update {material} ETA**. It opens the job's materials list on the card, with the arrival-date field focused. If the line isn't ordered: **Order {material} (set ETA)**. An ETA that moves a booked date then shows a preview with Apply (§6.18). The card then resolves at the next check if the job is no longer late ("No longer true in {ERP}"), or stays, with its headline redrawn.
- **Change due date**: disabled, with the tooltip "Comes with due-date editing ({internal ticket code})".
- The schedule plans follow under the heading "Or plan around it", then **Dismiss**. When a plan is recommended, the card shows the ordinary recommended layout (§4.3) instead of this box. The "nothing can save it" box has a 10 % bad-colour fill.
- A step booked to start before its material arrives shows "starts before its material (Boards) is in" in the job's details. The materials list says "· booked before it arrives" for the same thing.

### 4.5 Plan and proposal cards
- **Plan card:** a small header "⚡ Plan" with a status badge ("not applied yet", "applied", "refused", "simulated"), a title such as "Recommended: Move Grind Deburr (Job 4430) to Mon, 7 Dec", then the changes as a bulleted list ("Grind Deburr (Job 4430) → Mon, 7 Dec 0.3 h"). It shows the first 6 changes, then "All {n} changes" / "Fewer". Further lines: "Job X slips: due …, finishes …" (bad), "Job X still finishes …, due …" (warning), and warnings. The plan card has **no Apply of its own**: Apply is a separate action button beside it, with Undo for the whole plan. A plan that would overload a day can be previewed but not applied.
- **Proposal card** (for something typed or said): a header "⚡ Suggested change" with a status badge (pending, confirmed, cancelled, withdrawn, failed); the job-steps and intake proposals add " · Job N" to the header, what will change, its effect, and **Confirm** / **Cancel**. After a click it shows pending at once, then the result line in OK colour (no Undo on this generic card). A reason that blocks it disables Confirm and shows in red as the bare reason. A withdrawn proposal is dimmed to 60 %. A proposal whose status changed while the person was offline shows its current status without a reload.
- **Material intake proposal**, shown on the materials widget:
  - How each value was read: `"due Thursday" → Thu 3 Dec`.
  - Each line reads "{name} × {qty}" ("× ?" in red when there is no quantity) and "ordered · ETA {day}" / "not ordered" / "received", with " · needed at {step}". "We have it in stock" is read as Received.
  - When the assistant's reading of a date and the calendar's differ: "{day} (the assistant read {day}; the calendar's reading is used)".
  - Problems that block Confirm, shown beside it:
    - "Fri 27 Nov is in the past"
    - "No quantity in your message: add one"
    - "Give a quantity for {names}."
  - Warnings that don't block: "couldn't read 'end of next week': check the date".
  - ✎ to edit a row (State: Not ordered / Ordered / Received, ETA, quantity, supplier): edited values show "{fields} set by you", and the change is re-checked ("Checking…").
  - **Confirm {n} lines** / Cancel. A blocking reason shows beside Confirm ("Fix first: Boards: Fri 27 Nov is in the past"; several reasons are joined with "; "). After Confirm the lines show the app as their source, "· just now".
  - If a later message corrected it, the card dims with a disabled Confirm: "⚠ Out of date: you corrected this below. Use the newer one."
- **Job steps proposal** ("make assembly on 4430 8 hours"): headed "⚡ Suggested change · Job 4430" and titled "Edit job 4430 · 2 changes", showing only the changed rows. Each row has a badge (new, changed, removed, moved) and "+ " / "− " prefixes; "{name} picked by the planner" shows where the planner chose a person. Each row is editable before confirming (✎), except a row the proposal moves.
  - Warnings include "'sanding' matches 2 stations: pick one (Sanding, Finishing)".
  - Confirm is off while "Checking…", when the plan above was refused, while a station is not settled, or with "Nothing left to change". Its reasons show as "Fix first: {reason}". A second Confirm reads "Already confirmed". After Confirm, the result line has Undo.
  - The effect text is worked out when the proposal is made.

### 4.6 Undo and used buttons
- Undo restores the day, the person or the priority, and reopens the card. A second press says "Already undone."
- After use, every button in an answer shows **Done** (tooltip "Done: {effect}") and can't be pressed again, including buttons that only show something (like "Gantt of these"). A second press from elsewhere is refused with "That button was already used".
- A button whose data has changed shows **Out of date** in outline style with a warning triangle. Clicking it returns a fresh plan instead of acting. Its tooltip: "Something it was worked out from changed since. Click for a fresh plan; nothing changes until you apply it." Done wins over Out of date.
- An out-of-date **Undo** says what changed and writes nothing: "What it would put back changed since. Click to see what changed; nothing is undone."
- Used and out-of-date buttons lose their primary style.

---

## 5 Board

### 5.1 Behaviour
- The board is the set of widgets the person has pinned. It looks the same on every visit.
- Default widgets, all full width: KPIs (title "Shop", subtitle "this week"), **Load by work centre** (this week) and **Gantt by job** (next 2 weeks).
- A widget in a chat answer can be pinned when it is one of the ready-made views; a pinned widget keeps its own settings. Fit, plan, proposal, job-creation and intake cards can't be pinned. A composed view can be pinned only by asking in chat (§7).
- Framed widgets have a **"…" menu** (hidden when it would be empty) holding:
  - its settings, as groups of radio options
  - **Pin to board** (on a widget in chat)
  - **Full width / Half width** and **Remove from board** (on the board)
- **+ Add view** opens the palette's "Add to board" group (§1.5).
- Widget titles split into a title and a subtitle. Only one non-default setting, "% booked", is added to the subtitle. On the default board at 1440 × 900, at most four setting controls are visible at once.
- Tiles can't be reordered or freely arranged.
- **Refresh:** board widgets refresh when the ERP changes (checked every 15 seconds); they never show Out of date. Changing a widget's setting refreshes only that widget. Each footer reads "Updated just now / N min ago / N h ago": the last time its numbers were known to match the ERP.
- A tile does not refresh while its own preview is open or while someone is editing in it. After Apply it refreshes and the preview reads "Done · Undo".
- **Loading:** a grey placeholder. **Failed first load:** "Couldn't load · Retry". **Failed refresh** keeps the numbers: "Couldn't refresh · Retry · updated {time ago}".
- **Empty board:** "Board is empty. Say "add a widget for staff by station", pin from the chat, or press ⌘K."
- A widget that can't be shown: "Unsupported widget".

### 5.2 Settings per widget

| Widget | Settings |
|---|---|
| Load | Group by (Work centre / Person / Job); Range (Today, This week, Next week, Two weeks, Three weeks); Show (Hours free or over / % booked); a "Show N idle" checkbox |
| Gantt (timeline) | Group by (Job / Work centre / Person); Range (This week … Three weeks) |
| KPIs | Range (This week / Next week) |
| Jobs | Layout (List / Board); in List: Show (Due this week, Due next week, Will miss date, Unscheduled, All open) |
| People | Show (Now / Today) |
| Operations | none in the menu; what it shows (unscheduled, one person's, or one work centre's on a day) is set by asking |
| Staff by station | Rows (By station / By person); Range (Today, This week, Next week, Two weeks) |
| Attention | Severity (All / Critical only) |

### 5.3 Shared rules for values
- **Dates and ranges**
  - Ranges go up to three weeks (this Monday plus 21 days). "This week" and "next week" run Monday to Sunday.
  - A view asked for with specific dates covers at most 20 working days, and its title names the dates.
  - **Firm horizon:** days after today + 14 are hatched. The first such column header reads "{Wed 16} · tentative", and a dashed line carries "firm until {Tue 15 Dec}".
  - Weekend columns appear only when something is booked on them. They are muted, labelled "weekend", with 0 capacity.
  - "Today" and "this week" use the person's own day and time zone.
- **Colour meanings**
  - **Red means "this holds a job past its due date"** (or a station over capacity). It is always paired with ⚠ and words. Colour is never the only signal.
  - "Booked before its material arrives" is amber text. A plain wait is plain text.
- **Material state** is always a word plus an icon: "○ Needed", "◷ Ordered", "✓ Received". There is no red chip.
- **Where data came from:** a material line shows "Seed" (demo data), the app's internal name (set in the app), "Supplier feed" or "From stock", and when, as "2 h ago", "yesterday" or "3 Nov" (exact time on hover). The supplier, when known, sits above it.
- **Wait wording,** used wherever a step waits for a material:
  - "Waits for {material} (ETA {Fri 11 Dec})"
  - "Waits for {material} (not ordered: earliest {Wed 16 Dec}, after the 2-week horizon)"
  - "Needed later, at {step}" / "Needed earlier, at {step}: {step} now waits until {day}"
  - "{step} stays {day} · waits for {material} (ETA {day})"
- **Finish line,** always last in a preview: "Finishes {day}, due {day} ✓ on time", or "⚠ {n} working day(s) late", or "moving earlier doesn't help: {material} set the date".
- **Side effects** in a preview: "Pushes {work centre} past capacity on {day} (+{h} h)" (amber); "Slips job {no} to {day}" (red only when past its due date).
- **Formats:** most dates read "Thu, 17 Dec" with a comma (due dates, tooltips, plan and fit lines, card detail lines, the "What's on … on Thu, 3 Dec?" question). Day column headers read "Mon 7". Without a comma ("Thu 17 Dec"): dates on the job sheet and job card, on jobs-board cards, in material labels, and in some preview lines and sentences written by the server. The header shows "2026-12-04". Hours read "6 h", "2.3 h over"; percentages "85%". Numbers are right-aligned.

---

## 6 Widgets

Each widget below draws the same way on the board, in a chat answer and inside a card, but what it allows differs:
- **On the board:** the "…" menu with settings, width and Remove; clicks and drags work; never out of date.
- **In a chat answer:** the "…" menu with settings and Pin (for ready-made views); clicks and drags work; can go Out of date (§9.4).
- **Inside a Needs-you card:** no "…" menu, no Pin, no settings; Gantt bars can't be dragged and KPI tiles can't be clicked. Only clicks that ask a question work (and the materials list's own buttons).

### 6.1 Load (grid of rows × days)
- **Purpose:** where there is room and where a day is over capacity.
- **Rows:** work centres, people or jobs (Group by). **Columns:** working days in the range.
- **Cells:**
  - room left ("+5 h"), "full" when exactly booked, or over ("2.3 h over" with ⚠); or % booked ("85%", and "0%" for an empty capped day)
  - a row with no capacity limit shows hours booked
  - a zero-capacity cell is blank
- A booked weekend cell shows "{h} h over" with ⚠ in the over style.
- Tooltip: "{row} · {day}: {b} h booked of {c} h", with "(weekend)" or "(tentative)" added.
- When grouped by person, an "Unassigned" row shows hours booked ("4 h"), like any row without a capacity limit: a primary-coloured fill bar and body-coloured text, unlike the muted room text of the other rows.
- "Show N idle" (in "…") reveals rows that are idle for the whole range.
- **Hover:** booked / capacity. **Click** a cell: asks "What's on {row} on {day}?".
- **Keyboard:** each cell is its own button and Tab stop; there are no arrow keys.
- Past the firm horizon, columns are hatched with a "firm until {date}" label and a "tentative (past the 2-week firm horizon)" legend.
- Accessible name per cell: "{row}, {day}: {b} of {c} hours, {n} h free" (or "… over"). A zero-capacity cell is named "{row}, {day}: closed", or "…: closed, {h} hours booked" when something is booked on it.
- The row labels scroll out of view when the grid scrolls sideways, and long labels are cut ("Powder Coa…").
- **Empty:** "Nothing booked.", or "Nothing booked: {n} idle hidden." when idle rows are hidden.

### 6.2 Gantt (timeline)
- **Purpose:** when each step happens, what is late, and what waits for what.
- **Bars:** one per operation, on rows by job, work centre or person. Today is a column with a primary 5 % fill, a primary 50 % border and a semibold header (the person's today). A 2 px red line marks each job's required-by date.
- **Bar states:**
  - scheduled
  - in progress (striped)
  - late (red with ⚠)
  - on hold: grey, with a pause icon and the hold reason ("On hold" when none was given); a late bar on hold also gets a red outline and ⚠
  - proposed ("this change", dashed)
  - pushed over capacity (dashed red border, fill kept)
  - out of order (starts before a step it waits for has ended): a red notch on its left edge and a shuffle icon; its incoming arrow is dashed red
- **Rows:** 24 px per bar, so a one-bar lane is 26 px; a row grows to fit wrapped labels and the material label line (52–62 px is common). Next to each row label, a sub-label in primary-coloured 12 px text. At most 10 rows, ranked proposed → late, out of order or pushed over capacity → in progress → earliest due, then "Show all N". Groups with no bars are not drawn.
  - On a Gantt that can be dragged: grouped by person, every active person plus "Unassigned"; grouped by station, every station with capacity, empty ones included. Elsewhere, empty rows are left out.
- **Due date outside the range:** an edge arrow, "due Thu, 17 Dec →" (← when before).
- **Labels:** inside a bar that spans at least 40 % of the range, otherwise beside it on the side with room. A label inside a bar is cut with "…" when it doesn't fit; material labels are cut where the next label starts.
- **Arrows** link steps that wait for each other: always drawn when grouped by job, otherwise only for the hovered or focused job.
- **Material arrivals**
  - A box icon at each open material's ready date:
    - solid when ordered
    - outlined and dashed when not ordered
    - red when late
  - A dotted line runs to the bar that waits for it (a short tick when the date falls inside the bar).
  - The label "{material} · {Thu 17 Dec}" sits on its own line under the bar.
  - Its tooltip reads "{material}: ETA {day}, needed at {step}", adding ", holds the job past its due date" when late. Not ordered: "{material}: not ordered yet, waits until {day}, needed at {step}".
  - Off the range, it becomes an edge label: the box icon, then "Boards Mon 14 Dec →" (or "← Boards Mon 14 Dec").
  - The ready date is the ETA when ordered, and the first working day after the firm horizon when not ordered. There is none once received.
- **Hover tooltip:** step, hours, person, plus material notes: "{material} ordered · ETA {day}", "{material} not ordered", "{material} here". An out-of-order bar adds "out of order: starts before {step} ends ({Thu 3 Dec})", with "(Job {no})" when that step is on another job.
- **Due line:** a 2 px red vertical line at the job's required-by date when it is in range (tooltip "Due {day}").
- **Rows toggle:** "Show all N" / "Show fewer (first 10)".
- **Legend:** always lists scheduled, in progress, past due date, proposed and required by; the rest only when shown: pushed over capacity, material arrives, late material, not ordered yet, on hold, "out of order: starts before a step it waits for ends", "tentative (past the 2-week firm horizon)".
- **Weekend:** a muted "Sun 13" column, with "weekend" on the line under the date, appears between Friday and Monday only when something is booked on it.
- **Click** a bar, or a row label when grouped by job: asks "Tell me about job N". **Enter** on a focused bar does the same. When grouped by person or station, a row label sends "Show {label}".
- **Drag** (§8): a bar to another day or row, or a whole job by its grip "⋮⋮" before the row label (shown on hover or focus, always on touch), labelled "Move job {no}".
- **Gantts that can't be dragged:** the Gantt inside a plan preview ("with this change") and the Gantt in a fit answer.
- **In a fit answer:** the proposed job comes first, then up to 7 jobs that share its stations and days (at most 8 rows).
- **In a move result:** the job's Gantt covers both the old and the new dates.
- **Empty:** "Nothing scheduled in this window."

### 6.3 KPIs
- **Purpose:** four numbers that say whether today needs attention.
- **Tiles:**
  - **Will miss date** (jobs at risk)
  - **Overloaded days**, with a neutral hint "N h booked of M h"
  - **Unscheduled ops**
  - **Over budget** (hint "N operations over budget", shown only when more operations are over budget than there are cards)
- A tile is coloured only when its number is not zero: a clock for a warning, ⚠ for bad. Zero tiles can't be clicked.
- **Click** a tile: puts the matching list in the chat ("Show will miss date") with a Pin button. It never changes the board, and clicking twice gives two answers.

### 6.4 Jobs (list)
- **Columns:** **Job** (number, customer under it, and a red "Urgent" badge for urgent jobs) · **Due** · **Progress** (a 6 px bar) · **Next** (the next operation, "done" when none; hidden below 640 px; carries an "unscheduled" badge when the job has unscheduled steps).
- A late due date is red with ⚠.
- **Empty:** "No jobs."
- **Click** a row: asks "Tell me about job N", which opens the job card.

### 6.5 Jobs board (kanban)
- **Purpose:** where every job is, from waiting for materials to done.
- **Columns:** Waiting for materials · Ready · In progress · Done. Each column has a count, and counts say "of the 40 earliest-due jobs".
  - Done means every operation is done. A job leaves Done only when it is dispatched in the ERP.
- **Priority bands** inside each column: Urgent / High / Medium / Low. Empty bands hide, except while dragging. Jobs sort by due date inside a band.
- **Card:**
  - job number, customer and due date (red with ⚠ only when late)
  - a progress bar on In progress
  - Urgency shows by the band; cards carry no Urgent badge
  - **Waiting** cards show a wait line from their first material hold ("Boards ETA Mon 14 Dec").
  - **Ready** and **In progress** cards highlight every held step instead ("Assemble · waits for Boards, ETA Mon 14", "waits for Job 4402 (until …)"), so the planner can run jobs as a batch.
- A line above the columns reads "Counts are of the 40 earliest-due jobs", adding "· drag a card to another band to set its priority" when the board can be dragged and is not out of date.
- A late card reads "Due {day} · late"; a card with no date reads "Due no due date". Held-step lines have an amber 15 % tint. An empty column reads "No jobs". Jobs that fit no column are listed in a block "Not in a column … · Refresh to place them".
- After a band drop, a note on the card reads "Setting priority urgent…", then "Priority Urgent · Undo" with Close; after Undo, "Undone".
- **Click** a card: opens the job sheet ("Show job N").
- **Drag** a card to another band: changes its priority at once, "Priority Urgent · Undo", with no preview. Other columns dim while dragging, and a drop line shows between bands. Dropping on another column is refused: "A job's column follows its data".

### 6.6 People
- Who is working now (or today). Each row: a status dot (working, assigned or free, named for screen readers), the name, what they are on or "free", and "{h}/{capacity} h". With nobody to show, the list is empty.
- **Click** a person: asks "What is {first name} doing?".

### 6.7 Operations
- Unscheduled operations, or the operations of one person or one work centre on a day.
- **Row:** a state dot, the job number (a button that asks about the job), the operation name, "over budget" in red when it is, the person, "{h} h", then the day, "unscheduled" or "✓ done". There are no row buttons.
- **Empty:** "None."

### 6.8 Staff by station
- Who is booked at each station on each day. With Rows "By person" the title becomes "Stations by person · …" and each entry is a station.
- Each entry shows only the first word of its label, truncated ("Ar…", "Laser"), and is a button named with person, station, day and hours. **Click:** asks "What is {first word} doing?", which for a station reads "What is Laser doing?".
- **Empty:** "Nobody is booked in this window."

### 6.9 Attention
- The open cards from Needs you, as compact cards without their charts, with each card's own actions. Empty: "Nothing needs you right now." Severity can be All or Critical only; asking can also limit it to some card types.
- Its buttons act like the card's own buttons (§4.3).

### 6.10 Activity
Activity is not a widget: it is a tab only (§1.4).

### 6.11 Fit
- **Purpose:** the answer to "can we fit X hours before {date}?", and the last step of job creation.
- **Card:** a calendar-check icon (feasible, OK border and wash) or calendar-x (not feasible, bad border and wash). First line: "{name} · {h} h · due {day}". Then "Starts **{day}**, finishes **{day}** · {n} working day(s) to spare", or "· too late", or the reason it can't be placed. The assistant's sentence above it carries the yes or no.
- **Rows:** a basis line: "Split like the {template} template", "Split like Job {no}: {h} h, the closest past job", "{n} step(s) from the {template} template" (", with its BOM" when it has one) or "{n} step(s) as given". When the assistant split a bare total itself, it starts with "Proposed steps · ". Then each step's placement (station, person, day, hours), shown only when a placement has a person.
- The assistant's sentence carries the verdict, in its own words (e.g. "No—the earliest finish is after your cutoff…"). The tool's own text, used when the model doesn't rephrase it: "Yes. {name} ({h} h, split like …) fits if it starts {day}: it finishes {day}, {n} working day(s) before {day}." or "No: {name} ({h} h…) can't finish before {day}. {reason}."
- The card has no button of its own. The action beside it depends on the question:
  - a bare total ("40 hours"): **Create {name} from these steps** opens the job-creation card (§6.17) with these rows; nothing is written yet
  - given steps: **Create {name} & schedule** creates and books the job at once (effect "Creates the job in {ERP} and books {n} step(s) {day}–{day}"), with Undo
- The answer also carries a "Load with this job added" widget, with the affected cells ringed (2 px).
- With no placement possible, only the verdict shows, with no Gantt.

### 6.12 Proposal
- A change waiting for a click (§4.5): "⚡ Suggested change", title, effect, status (pending, confirmed, cancelled, withdrawn, failed) and **Confirm** / **Cancel**. A withdrawn one is dimmed with "⚠ Out of date: you corrected this below. Use the newer one."

### 6.13 Plan
- A set of changes with its impact (§4.5). Apply is a separate action button beside it. Its Gantt and Load previews show the change.

### 6.14 Facts
- A short list of label–value pairs. Composed views are presented this way (§7).

### 6.15 Job card (the job widget in view mode)
The job card and the job sheet (§6.16) are one widget: the card is its view mode, and **Edit steps** switches it to edit mode in place.
- **Purpose:** one job at a glance.
- **Header:** the job number and customer, "due {day}", an Urgent badge when urgent (hidden in edit mode), and "⚠ finishes Wed 9 Dec · 1 day after due" in bad colour (warning colour when the only problem is unscheduled steps). With unscheduled steps: "finishes {day} or later · … · 1 step unscheduled", or only "1 step unscheduled". A job with every step done shows "All steps done" and no Edit button.
- **Rows:** a main line "{step} · {station, when it differs from the step name} · {person} {h} h", then a status line with state as icon and word, date, actual and budget, e.g. "Powder Coating · Lee 4 h" / "○ Not started · Wed 9 Dec · actual 0 h · budget 4 h".
  - A step that ends after the due date shows its date in red with "⚠ after due".
  - A finished step shows "✓ done", never "unscheduled".
- **Row menu:** each row has only a "⋯" menu with **Ask about this**, which sends "Tell me about {step} on job {no}". There are no move, assign or hold buttons on the card.
- **Status line:** "3 steps · none started · no materials recorded", "3 steps · 1 done, 1 working · 2 materials, 1 still to arrive", or "3 steps · all done · all materials here".
- **Links:** "Gantt · Materials · Graph", text links separated by "·", hidden in edit mode. Each sends a labelled click ("Show gantt of job N") and shows that view in the chat. The Gantt runs from the job's first start to the later of its last end and its due date. When the card is out of date they are disabled with "Refresh first".
- **Edit steps:** an outline button with a pencil icon; disabled with "Refresh first to edit" when the card is out of date.
- **Fallback:** a job shown without its step rows draws an older layout: customer, Urgent, due, an "actual / budget h" bar and an Operations list.

### 6.16 Job sheet (a job's steps, graph and materials together)
Opened from a jobs-board card or by asking to show a job. It stacks three blocks: the job widget (§6.15, with its edit mode below), the **graph** (§6.19) and the **materials** (§6.18). Each block can be edited where it sits and pinned on its own.
- **One edit mode, three ways in:** ✎ Edit steps on the job widget, and **Edit dependencies** in the graph's "…" menu, open the same edit mode with one shared set of pending changes; its preview sits under the job widget. A job-steps proposal typed in chat (§4.5) edits the same job: whichever is applied first makes the other Out of date.

**View mode**
- Each step row leads with its name, then station or person, state and dates.
- **Status line** per step:
  - a state word and icon: ✓ Done, ◐ Working, ○ Not started, ⏸ On hold
  - booked days ("Tue 8 – Wed 9 Dec" or "unscheduled")
  - "actual {a} h · budget {b} h"
  - any wait
  - "To do set in the app · {time ago}" while a person's hours are in force
- A late step is flagged "⚠ … 1 day after due".
- **Empty:** "Job {no} has no steps yet." with **+ Add step** and "Or say 'add 4 h CNC then 6 h assembly to {no}'".
- When a suggested change to these steps waits in the chat: "A suggested change to these steps is waiting in the chat · Show it".

**Edit mode** (**✎ Edit steps**, left with **Done editing**)
- **Hours** are the hours still to do: an editable "To do" text field, rounded to 0.1 h, more than 0.
- **"After" chips** say which step this one waits for:
  - solid when a person set it
  - dashed, ending "· BOM order" or "· process order", when it comes from the job's structure
  - "After none (runs in parallel)" when it waits for nothing
  - The "+ after…" menu greys out options that would loop ("Paint · would loop: Paint → Sanding → Paint"). Its last item is "No other step (runs in parallel)".
- **Person picker:** "{name} · {free} h free". Its empty option is "Nobody set". Its footer says "Only people qualified for {station} are listed." There is no free-text entry.
- **Add step** ("+ Add step" / "Add step after…") opens an inline form: a "Station…" menu ("Pick a station"), "first step" or "after {step}", **Add** / **Cancel**. A new row reads "New step · placed when you apply".
- **Remove:** the row stays struck through with **Restore** in its "⋯" menu. A step that can't be removed offers **Put on hold…**: an inline field (placeholder "Reason, e.g. waiting for the customer"; empty gives "Say why it is on hold"), then "Done · Undo".
- **Reorder:** a grip on every row; on rows that can't move it is disabled, with the reason as its tooltip. A drop line shows between rows, never above a started step. The "⋯" menu has Move up / Move down ("Move up · below a started step"), or "Can't move: {reason}".
  - The preview says "Order changed; nothing waits differently", or "Sanding now waits for Paint (was Assembly)" and "Paint moved to row 2, after Weld". A step name that matches several stations: "'sanding' matches 2 stations: pick one (Sanding, Finishing)".
- **Pending changes:**
  - Every change joins one set, which is re-checked as a whole ("Checking…").
  - Changed rows get a rule on the left, and old values are struck through ("8 h ~~6~~").
  - The preview is titled "Edit job {no} · {n} changes", lists each change with ✕ (tooltip "Drop this change"), then the plan lines (what moves, the finish line), then Apply.
  - Notes appear when the job changed underneath the edit, each with Dismiss.
- **Apply {n} changes** (or ⌘/Ctrl+Enter) writes them all, then reads "Done · Undo"; Undo reverses the whole set. When the sheet is out of date, Apply becomes **Refresh and re-check**. Leaving asks "Discard {n} changes?" with **Discard** / **Keep editing**.
- **Priority** is a menu in the header, in edit mode only, that applies at once ("Priority Urgent · Undo"). It is not part of the pending set.
- **"Ask about this"** is in each step's "⋯" menu.
- **Locked fields** show 🔒. The reason is the tooltip, is read by screen readers and shows on tap:

  | Where | Wording |
  |---|---|
  | Station of a step that comes from the ERP | "Station comes from the product's routing in {ERP}. Change it there." |
  | Removing a step that comes from the ERP | "{ERP} tasks can't be removed here. Put it on hold instead." |
  | A working step's station, order and "after" | "Started: its station and what it waits for can't change now." |
  | Removing a working step added in the app | "Started: put it on hold instead." |
  | A done step | "Done: can't be changed." |
  | Customer | "The customer comes from the ERP. Change it there." |

  Hours to do and the person stay editable on a working step.
- **Refusals:**
  - "These steps wait for each other in a loop: Assembly → Sanding → Assembly."
  - "Hours must be a number more than 0"
  - "0 h left means it's finished: mark it done in {ERP}"
- **States:**
  - "Checking…" while re-checking.
  - A failed check keeps the changes and shows "Couldn't work out that change: {reason}. Nothing changed. Try again" with only Cancel.
  - Out of date: Apply becomes "Refresh and re-check". After the refresh, each change that no longer applies gets its own line ("Edging finished meanwhile; your change to it was dropped").
  - **Cancel** drops the pending set without asking; every other way out asks "Discard {n} changes?".
- **Graph while editing:** an added step gets its node and arrows on Apply; a removed step's node stays as it is until Apply.

### 6.17 Job creation (the "New job" card)
- **Purpose:** create a job from its steps, see where it would go in the shop, then create it in the ERP and book it. It is the only way to create a job in the app.
- **Where it appears:** in the chat, as a card in the assistant's answer. It isn't a board widget and can't be pinned.
- **Opened by:**
  - the "Add a new job" chip in the empty chat or the palette
  - typing or saying a job ("new job for Hale, 2 h CNC, then 3 h edging, then assembly 6 h, by the 18th")
  - a template ("use the kitchen template")
  - **Create {name} from these steps** beside a fit answer for a bare total (§6.11)
- The assistant's sentence above the card asks for the first thing still missing: "What should I call the job?", "Which customer is it for?", "What are its steps (station and hours each)?" or "When is it required by?", adding "(also missing: {internal field names, e.g. customer, steps, due})". When nothing is missing: "Everything I need is here. Check capacity and create it?"

**Anatomy**, top to bottom, inside a 14 px-radius card with a 2 px border (primary at 50 % while open; muted and 80 % opacity once closed):
- **Title row:** "New job" or "New job · {job name}" (semibold), and on the right a badge: "{n} to go" (outline) while required fields are missing, "ready" (primary) when complete, or the closed status ("submitted", "cancelled").
- **Fields,** each in its own 10 px-radius box. A missing field has a primary 5 % fill and a primary ring; the first missing field has a stronger ring. A label (12 px medium) has a red "*" when required, a spinner while saving, and a green check once filled.
  - **Job name*** (text, placeholder "e.g. Hale kitchen").
  - **Customer*** (text, placeholder "Search {ERP} customers"), with up to 6 one-tap chips: customers with jobs on the floor first, then the rest, filtered by what is typed. A name the ERP doesn't know shows the hint "Not an {ERP} customer yet; the job will go to the first customer in this prototype".
  - **Required by*** (date), with chips "{day} · earliest possible" (when the steps can be placed), "{day} · end of next week" and "{day} · in 2 weeks".
  - **Priority** (chips Low / Medium / High / Urgent; default Medium).
  - **Notes** (text, placeholder "optional").
  - A field saves on Enter or when it loses focus. A value the server rejects shows its sentence in red under the field ("Hours must be a number").
- **Steps*** block (1 px ring, 10 px radius):
  - **Start row:** "Start from", then chips: up to four templates (those matching the job's name first, then those using the closest past job's stations; each with a hint "{n} steps[ · BOM][ · like the closest past job]"), **Closest past job** (hint "Job {no}"; shown when the rows have a total and a past job exists) and **Start empty**. The chip the rows came from is filled. On the right, **Save as template** (bookmark icon) opens an inline "Template name" field (default the job's name) with **Save**; Enter saves, Escape closes. The chips and Save are off while a row edit is unsent.
  - **Header line:** "Steps*", where the rows came from ("· from the {name} template", adding "(its BOM comes with Create)" when it has a product structure; "· like the closest past job"; "· read from your message"), a spinner while saving, and on the right "Total {n} h" (read-only).
  - **Each row** (8 px radius, muted 40 % fill, 6 px padding): "{n}." · a station menu · an hours field with "h" · a person menu ("Auto: {name}" or "Auto (planner picks)", then each qualified person as "{name} · {free} h free") · the booked days ("Tue, 8 Dec – Wed, 9 Dec") once placed · on the right ↑, ↓ and ✕ buttons ("Move step {n} up", "Move step {n} down", "Remove step {n}").
  - Under each row, **After**: a chip for every other row ("1. CNC") plus "none (in parallel)"; selected chips are filled. A "row above" link sets the row to wait for the one above.
  - A row read from typed text shows "Read: "{phrase}" → {value} · …" in muted text.
  - Row problems show in red under the row, with a red ring on it; problems for the whole list show under the list.
  - **+ Add step** (round chip) adds a row.
  - There is **no total-hours field**: the card asks for steps, never a bare total. Removing a row passes its "after" links to the rows that waited for it.
- **Footer:** **Check capacity & create** (small primary button with a calendar-check icon; disabled while anything required is missing; a spinner while working) · **Discard** (ghost) · while fields are missing, the hint "Answer here, by voice, or tap a suggestion".

**What happens on Check capacity & create**
- The assistant places exactly these steps. Nothing is written yet.
  - **Something still missing:** the next question again.
  - **It doesn't fit:** "{fit text} Change the due date?" with a button **Make it due {day}** (effect "Updates the draft; nothing is created yet").
  - **It fits:** the card closes ("submitted") and a fit answer (§6.11) shows where each step lands, with a button **Create {name} for {customer}** (effect "… · customer {c} · {priority}").
- Clicking **Create {name} for {customer}** creates the job in the ERP and books its steps at once, as one change with Undo. The plan is titled "Create {name} and book {n} step(s)[ with the {template} template's BOM]", and the reply reads "Done: Create …."
- A person who isn't qualified for a step's station is refused: "{name} is not qualified for {station}. Qualified: {top 3 by free hours}." An unknown name: "No person "{name}". Qualified for {station}: {top 3}."
- **Discard** answers "Discarded the draft."
- **After creation:** Undo removes the job's steps and structure, but the job itself stays in the ERP, which can't delete a job. Steps created in the app exist only in the app, and clock-ons in the ERP don't cover them; such a job is not shown as Done on the jobs board.
- A field in error re-sends when it loses focus. Templates whose stations aren't on the board are not offered.
- **Failed create:** "Job N was created in the ERP with no operations; {the app's internal name}'s store refused them ({raw error})".

**Other behaviour**
- **One live card:** over several turns only the latest card is live. Earlier copies collapse to a dashed box reading "Job form · continued below".
- The person can keep filling the card by chat or voice ("customer is Hale", "make step 2 four hours"); each answer updates the same card.
- **Nothing understood:** "I didn't save anything. I have: {what it understood}. Say it in your own words and I'll read it back."
- **Unknown template:** "No template "{name}". Templates: {names}."
- **Save as template** results: "Done: Save {name} as a template…."; errors "Give the template a name.", "The card has no rows to save as a template.", "A template named {X} exists."

### 6.18 Materials
**Header and summary**
- Title "Materials", with the subtitle "Job {no} · {customer} · due {date}".
- The summary names the cause and the due date, never the finish date:
  - "⚠ Boards holds Laser Cut past the due date (Fri 11 Dec)" (red band)
  - "Ready Mon 14 Dec · 1 line still to arrive"
  - "All here: ready now"

**Rows** (sorted by what blocks soonest)
- **Layout:** state chip | name "× qty unit", its place in the product ("Hull › Deck") and a wait line | where the data came from.
- **Wait lines:**
  - Ordered: "ETA {day} · needed at {step} ({step's day})"; with no ETA: "Ordered · needed at {step}"
  - Needed: "Not ordered · {step} waits until {day}"
  - Received: "Here · needed at {step}"
  - No consuming step: "Not tied to an operation (job has none open)"
- A row that holds the job past its due date is red with ⚠ and ends "· past due". "Booked before it arrives" adds amber "· booked before it arrives". Only a late material is red.
- "Needed at {step}" is a link that opens the job graph with the line picked up, ready to move.
- **Row "⋯":** **Ask about this** ("What's holding {step} on {job}?") and **Mark received**.

**Editing in place**
- An "Edit {name}" button (shown on hover or focus), or a click on the row, opens State, ETA (required when Ordered), Qty and Supplier fields in place. Esc leaves.
- A change that moves no date applies at once ("Done · Undo"). One that moves a booked date shows a preview under the row with **Apply** / **Cancel**. If nothing changed, the editor closes.
- **Titles:**
  - "Hinges ETA Fri 11 → Wed 16 Dec"
  - "Hinges received"
  - "Hinges ordered, ETA Wed 16 Dec"
  - "Hinges not ordered"
  - "Hinges qty 24 → 26 · supplier Supplier A → Supplier B"
- **Errors:** "Nothing changes", "Ordered needs an ETA", "Quantity must be more than 0".
- An open editor follows its row when data refreshes: untouched fields take the new values, and typed values stay.

**Empty**
- "No materials for job {no} yet." with an example of what to say.
- "Start from a template:" then **template buttons** (every template with a product structure; no limit), ranked by how many of the job's steps each covers. A button expands in place to its lines grouped by where they go, all ticked, then **"Use these lines (N)"** (disabled when none is ticked). Nothing is written until the person confirms.
- **"Copy from a past job ⌄":** a toggle that opens other open jobs with materials, labelled "Job {no} · {customer}", same customer first, at most 4. It is hidden when there are none.

**Intake mode** (materials typed or said in chat): see §4.5.

### 6.19 Job graph
- **Purpose:** what a job is made of and what waits for what, left to right.
- **Layout:**
  - material lines on the left
  - steps, with sub-assemblies as labelled boxes that contain their steps
  - arrows for "waits for"
- **Nodes:**
  - A step shows its name and "{date} · {station} · {h} h"; an unbooked step reads "not booked".
  - A material shows its state word and "ETA {day}"; a material not ordered reads "○ Needed · until {day}".
  - Done steps show ✓ in a lighter weight.
  - Every node is a button with its full name.
- **The finishing path** (the steps that set the finish date) is drawn heavier.
- **Folding:** it opens folded to the blocking path, with the rest as "+{n} ready" / "+{n} here". A toggle reads "Show all ({n} folded)" / "Blocking path only". The step a late material holds always stays visible.
- **Links** from a material to the step it holds carry no label. A late link is drawn red. A late step gets a red border and a "⚠ " prefix.
- **Legend:** "sets the finish date" (a heavy line) and "⚠ late".
- **Click** a node: asks "Tell me about {label} on job {no}". Clicking a folded "+{n} ready" node expands its group instead. Sub-assembly boxes are labelled "{label} {sub}".
- **Moving a material to another step:**
  - Drag a material line onto a step; valid targets get a dashed ring.
  - The drop shows a preview titled "{material}: needed at {step} (was {step})", led by "Needed later, at {step}: {step} now waits until {day}" (or "earlier"). Cancelling says "Cancelled. {material} stays needed at {step}".
  - Dropping on its current step or off-target cancels.
  - Started and done steps are not targets.
- While moving: "Moving {material}: … Drop it on an operation with a dashed ring; Escape cancels." At rest the hint is "say in chat which operation needs it".
- **Wording:**
  - "{material} was already used at {step}"
  - "{step} is done"
  - "{step} has started"
  - "{material} is already needed at {step}"
  - the hint "{material}: press Space on it, or drag it, to move it to another operation"
- **Edit dependencies** (in the graph's "…" menu, or ✎ Edit steps):
  - A ○ handle appears on each open step. Drag from the step that must finish first onto the step that waits.
  - A dashed curve shows the readout "Sanding waits for Assembly".
  - A banner reads "Editing dependencies: drag from a step's ○ onto the step that waits, or focus a step and press L. Tab to an arrow and press Delete to remove it."
  - Arrows can be focused ("Sanding waits for Assembly, set by you. Delete to remove."); Delete or Backspace removes one. Arrow buttons read "Remove", "Take it back" or "Put it back".
  - While linking, the readout says "Linking from {step}: … Drop it on the step that waits; Escape cancels." Refusals: "{step} already waits for {step}", "{step} can't wait for {step}: {why}", "{step} can't wait for itself", "Nothing here can wait for it".
  - Deleting a dashed arrow (set by the product structure or the process order) turns that step's other dashed arrows solid. Removing a link and then drawing it again drops the change.
  - Loops are refused with the loop named. **Done editing** leaves.
- **Sub-assembly "…" menu:** Rename…, Move to…, Delete… (deleting moves what was inside up one level). Each opens an inline form ("Pick a node…", or "Nowhere else to move it") with **Preview** / **Cancel**, and shows a preview first. The menu is hidden while out of date, while editing dependencies or while a preview is open.
- **Empty:**
  - "Job {no} has no steps yet."
  - "No materials recorded yet." with **Add materials**, which opens the job's materials in the chat.

---

## 7 Views the assistant composes

A person can ask for a view no ready-made widget covers, e.g. "Who has free time over the next three weeks? Show it as a heat map." The assistant writes the view's definition from fixed building blocks (a data source, filters, grouping, a window of at most three months, a visual type, colour rules, click actions); the app checks it and fills it with the shop's data. The assistant never invents numbers. The chosen visual (a heat map, say) is part of the definition; the view is presented as the description below.

- **What shows:** a Facts list (§6.14) under the view's title. It describes the view rather than showing its data: one line per part of the definition (the part as the label, a plain phrase as the value), plus "rows: {shown} of {total} {scope}", at most 40 lines. The rows themselves are not drawn as a table or chart.
- **Changing it:** further messages change the latest view ("make it red only past the due date", "add the customer column"); each answers with an updated list.
- **Pinning:** asking in chat ("pin it", "pin it half width") puts it on the board, where it shows the same list. Its "…" menu has no settings and no Pin.
- **Refusal:** "I couldn't build that view: {internal field path} {message}; …" with up to 3 one-tap fixes (labels up to 60 characters). A broken view is never shown.
- **Gaps:** final refusals are listed in the Context tab under "View gaps — views that could not be built".

---

## 8 Direct interaction

### 8.1 Where drags exist
- **Gantt:** a bar to another day, a bar to another person or station row, or a whole job by its grip.
- **Jobs board:** a card to another priority band.
- **Job graph:** a material line to another step; dependency arrows in edit mode.
- **Job sheet:** reordering steps in edit mode.

Places a drag can't land are not targets. Out-of-date widgets can't be dragged: there is no grip, and hover or Space says "Refresh first to move things".

### 8.2 How a drag works

| | Mouse | Keyboard | Touch |
|---|---|---|---|
| Pick up | press and move 4 px | Space | long-press (300 ms) |
| Move | drag; a label follows ("Wed 2 Dec", "Sam · Thu 3 Dec") | ←/→ a day, Shift+←/→ five shown columns, ↑/↓ another row or band | drag |
| Drop | release → preview | Enter → preview | release |
| Cancel | Esc, or drop where it started | Esc | drop where it started |

- While dragging, the ghost is a dashed outline and the original fades.
- Screen readers hear "Picked up job 4430. Wed 2 Dec. Press Enter to preview, Escape to cancel." Focus moves to the preview's Apply, and back to the bar on Esc or Done.
- Days before today can't be dropped on. A drop onto a full day isn't refused: the scheduler books where there is room and the preview says where and why.
- A bar dropped on a person not qualified for it is refused: "{person} isn't qualified for {step}", with only Cancel.
- A step that comes from the ERP can't change station ("{step} is an {ERP} task: its station comes from the product routing"). Dropping on "Unassigned" unassigns.
- When grouped by job, bars only move sideways.
- A whole job dragged by its grip keeps its step order, and no step lands before its material arrives. The preview says where the job lands, not where it was dropped.
- A drop on a weekend column is placed by the scheduler on the next day with room; the preview says so.

### 8.3 The preview after a drop
- An inline block under the widget, ruled on the left, titled with what was asked ("Move job 4430 to start Wed 2 Dec").
- **Its lines:**
  - what moves ("Laser Cut Thu 3 → Wed 2 Dec", "{step} stays {day}"; "Job {no}: {step} …" for a step of another job; "{step}: {from} → {to}" for a person change)
  - why ("{step} is full on {day}, so it starts {day}"; "{step} can't start before {previous step} ends, so it starts {day}"; "{person} is away on {day}, so {step} starts {day}"; "· {day} isn't a working day"; "{person} isn't qualified for {step}, so {other} takes it")
  - station-only bookings ("Nobody qualified for {station} has room on {days}: booked on the station only"; "Booked on {station} only, with nobody on it")
  - the finish line ("Finishes Thu 10 Dec, due Fri 11 Dec ✓ on time")
  - side effects
- Then **Apply** / **Cancel**. Nothing is written until Apply. While it is worked out: "Working out the move…". After Apply: "Done · Undo" with **Close**; after Undo, "Undone". The chat records "Done: {plan title}."
- Refused lines replace Apply: "No room: {reason}", "Nothing changes: it already starts there", "Breaks a shop rule: {rule}".
- **Drag readouts:** "{day} is before today: not a target", "Outside the shown days".
- **Only one preview per widget:** other gestures there say "Finish the open preview first".
- **Data changed meanwhile:** "Something changed since: here is the new plan". With the preview open and the widget out of date: "Out of date: Apply shows a fresh plan first".
- **Refused:** the reason, with only Cancel.
- **The scheduler failed:** "Couldn't work out that move: {reason}. Nothing changed. Try again".
- The drop and its Apply appear as the person's labelled messages in the "Board changes" chat (§2.5).

### 8.4 Clicks that ask

| Click | Sends |
|---|---|
| Load cell | "What's on {row} on {day}?" |
| Gantt bar or row label | "Tell me about job N" |
| Jobs row, job number in Operations | "Tell me about job N" |
| Jobs board card | "Show job N" (opens the job sheet) |
| Person, staff entry | "What is {first name} doing?" |
| Graph node | "Tell me about {label} on job {no}" |
| KPI tile | "Show {tile name}" (a list with Pin) |

## 9 States

### 9.1 Loading
Grey placeholders, "Thinking…", "Checking…", "Working out the move…", "Working…".

### 9.2 Empty

| Where | Text |
|---|---|
| Board | "Board is empty. Say "add a widget for staff by station", pin from the chat, or press ⌘K." |
| Needs you | "Nothing needs you right now." |
| Chats | "No chats yet. Ask something to start one." |
| Activity | "No commands yet." |
| Context | "Nothing in focus yet.", "No turns yet.", "No view has been refused yet." |
| Memory (in Context) | "Nothing yet. Say "remember that my default range is next week", or approve, dismiss or undo a recommended plan." |
| Timeline | "Nothing scheduled in this window." |
| Load | "Nothing booked.", or "Nothing booked: {n} idle hidden." |
| Staff | "Nobody is booked in this window." |
| Jobs | "No jobs." |
| Operations | "None." |
| People | no text: the list is empty |
| Attention | "Nothing needs you right now." |
| Materials | "No materials for job {no} yet." |
| Job graph | "Job {no} has no steps yet." |

### 9.3 Errors
- "Couldn't load · Retry"
- "Couldn't refresh · Retry"
- "Didn't go through · Retry"
- "Interrupted by a restart · Retry"
- "Can't reach the ERP"
- Field errors in words ("Hours must be more than 0").

### 9.4 Out of date
- A widget in an old chat answer whose data has changed shows "Out of date · Refresh". Refresh updates it in place.
- Only widgets are marked; an old reply's sentences are never marked Out of date.
- The mark survives a reload.
- A Refresh that fails leaves the widget Out of date and raises a toast.
- Out-of-date widgets can't be dragged or edited.
- Board widgets are never out of date; they refresh themselves.

---

## 10 Accessibility

### 10.1 Seeing and reading
- Every button has a name. Load cells are read as "Laser Cut, Tue 1 Dec: 18.3 of 16 hours, 2.3 h over".
- Finished answers are read once by screen readers; messages already in a chat are not read out when it loads. Previews and applied changes are announced.
- Every focus stop shows a 2 px outline in the text colour, 2 px out, also when focus is moved by the app. Library buttons, badges and inputs add a faint 3 px ring.
- At most one tooltip is open at a time; Escape closes it.
- Colour is never the only signal: icons, stripes, hatching and words carry meaning too.

### 10.2 Target sizes
- With a mouse, targets are at least 32 px, with these exceptions: the job graph's sub-assembly menu and arrow buttons (20 px), its ○ link handles (16 px), the job-creation ↑ / ↓ / ✕ buttons (about 22 px), the "All {n} changes" link, the jobs-board note's Undo and Close (24 px), Delete in the Context tab's memory (24 px), and the Gantt job grip (20 px wide).
- On touch screens every control grows to at least 40 px tall and keeps its width (icon buttons 32 × 40, 36 × 40). Only Gantt bars are exempt.

### 10.3 Keyboard paths
- Every drag has a keyboard path (§8.2).
- **Gantt:** ↑ / ↓ also reach rows behind "Show all"; Unassigned is last.
- **Jobs board:** after Undo, focus returns to the card.
- **Job sheet:** Tab walks the fields in order; Enter commits a field, Esc reverts it, Delete removes a focused chip. A change is announced with its effect ("2 changes. Finishes Mon 14 Dec, on time.").
- **Job graph, moving a material line:** arrow keys step through the steps it can go to, wrapping at the ends; each is announced.
- **Materials editor:** Enter saves; Esc closes and returns focus to where it was.

---

## 11 Wording rules
- Short and plain. No technical text on screen.
- The assistant says a change happened only when it did; otherwise it says "proposed".
- Failure forms:
  - "Couldn't refresh · Retry"
  - "Didn't go through · Retry"
  - "Interrupted by a restart · Retry"
  - "Out of date · Refresh"
- Say "visit", never "session".
- Dates mostly read "Thu, 17 Dec"; day column headers read "Mon 7" (§5.3).

---

## 12 Visual specification

This section gives the measurements needed to draw the screen exactly. Sizes are CSS pixels. "Light / dark" pairs give both themes; the theme follows the operating system, and there is no toggle.

### 12.1 Wireframes

**Main screen at 1440 × 900 (Needs you open, one card expanded)**

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ [✦] Shop Assistant                                                          [⌘ K]  [⟳]       │ header, 53 px, card surface
│     Prototype · live on {ERP} · 2026-12-04                                                   │
├───────────────────────────────────────────────┬──────────────────────────────────────────────┤
│ ┌[▦ Board][((•)) Needs you 13][↺ Activity][⊙ Context]┐  [+ Add view] │ [💬 New chat  ]   [⌫ Clear context] [⊕ New chat] │
│ └──────────────── tab list, 40 px ───────────┘│──────────────────────────────────────────────│
│ Critical · 12                                 │ While you were away · last here 48 h ago  Dismiss │
│ ┌───────────────────────────────────────────┐ │ (No floor fix) Nothing on the floor helps… 12:14 am│
│ │⚠ Job 4430 (Customer) will miss…  [⚡ Move …] ⌃│ │ (No floor fix) Nothing on the floor helps… 12:29 am│
│ │  Required by Mon 14 Dec, but … · 3:08 am  │ │ (Recommended)  Recommended: Move …          2:00 pm│
│ │  Move … to Mon 7 Dec: 1 change(s) · no job slips│├──────────────────────────────────────────────┤
│ │  ┌ ⚡ Plan                   (not applied yet)┐│ │ ┌ - - - - - - - - - - - - - - - - - - - - - -┐ │
│ │  │ Recommended: Move … to Mon, 7 Dec         ││ │ ╎ Ask by typing, or hold the mic and speak.  ╎ │
│ │  │ • Grind Deburr (Job 4430) → Mon, 7 Dec 0.3 h│ │ ╎ ⌘K for everything else.                    ╎ │
│ │  └───────────────────────────────────────────┘│ │ ╎ (Add a new job) (Can we fit … 40 hours …?) ╎ │
│ │  ┌ Job 4430 (Customer) on the plan ─────────┐ │ │ ╎ (What needs me?) (Add a widget for …)      ╎ │
│ │  │ Fri 4 Dec – Mon 21 Dec                    │ │ │ ╎ (Gantt for next week …) (Who's working?)   ╎ │
│ │  │ [Gantt: label column | day columns | bars]│ │ │ └ - - - - - - - - - - - - - - - - - - - - - -┘ │
│ │  │ legend                                    │ │ │                                              │
│ │  └───────────────────────────────────────────┘ │ │                     (thread, muted tint)     │
│ │  [Flag as Urgent (dates do not change)] [Tell the customer]│                                   │
│ └───────────────────────────────────────────┘ │                                              │
│ ┌⚠ Job 4411: Steel tube holds Brake Press …  [⚡ Update Steel tube ETA] ⌄┐│ ← folded card row 46 px │
│ ┌⚠ Job 4402: Boards holds Grind Deburr …      [⚡ Order Boards (set ETA)] ⌄┐├──────────────────┤
│                                               │ [🎤] [Ask, or tell it to do something…   ] [🔈] [➤] │ composer, card surface
└───────────────────────────────────────────────┴──────────────────────────────────────────────┘
   work pane ≈ 53.5 %, right border 1 px              chat pane ≈ 46.5 %
```

**Chat answer**

```
 (✦)  One short sentence answering the question.            ← 24 px round avatar, then text 14/22.75
      ┌ widget frame ─────────────────────────────── … ┐
      │ Title                                          │
      │ subtitle                                       │
      │ (body)                                         │
      └────────────────────────────────────────────────┘
      [⚡ Primary action] [Secondary action] [Dismiss]   ← buttons wrap, 8 px gap

                          ┌───────────────────────────┐
                          │ 🎤 can we fit 40 h before…│  ← user bubble, right, max 85 % width
                          └──────────────────────────┘╯   (bottom-right corner 6 px)
```

**Needs-you card, collapsed and expanded**

```
┌────────────────────────────────────────────────────────────────────────┐
│ ⚠  Title on one line, cut with "…"            [⚡ Primary action]   ⌄  │  min 32 px row, 6 px / 12 px padding
└────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│ ⚠  Title …                                    [⚡ Primary action]   ⌃  │
│    Detail line · {time}          (muted 14 px; the time 12 px)          │  body indented 24 px
│    Plan summary line                                                  │
│    [embedded plan card]                                               │
│    [embedded widget]                                                  │
│    [Action] [Action] [Dismiss]                                        │
└────────────────────────────────────────────────────────────────────────┘
```

**Widget frame**

```
┌──────────────────────────────────────────────── 14 px radius, 1 px border, 12 px padding
│ Title (14 px semibold)                     [⋯] │ ← 32 px icon button, menu 208 px wide
│ Subtitle · non-default settings (12 px muted)  │
│                                                │ 8 px
│ body                                           │
└────────────────────────────────────────────────┘
  Updated just now                                 ← footer outside the frame, 12 px, 4 px inset
```

**Gantt**

```
            │ Fri 4 │ Mon 7 │ Tue 8 │ … │ Fri 18 ┆ Mon 21     │  day headers; "tentative" under the first hatched day
            │       │       │       │   │        ┆ tentative  │
            │                              firm until Fri 18 Dec ┆│  10 px label at the dashed horizon line
────────────┼──────────────────────────────────────────────────┤
Job 4430    │ ███ Assemble                          │          │  24 px per bar (a one-bar lane 26 px), bars 20 px tall, 2 px inset each side
(Customer)  │  ▌⤨██ Powder Coating                   │ due line │  label column 150 px; minimum width 520 px
            │                    ███ ⇢ Mig Weld      │ (2 px red)
            │                                  ██⚠ Grind Deburr│
────────────┴──────────────────────────────────────────────────┘
● scheduled  ● in progress  ⚠ past due date  ⌜⌟ proposed  | required by  ⤨ out of order  ▨ tentative   ← legend, 10–12 px swatches
```

**Load**

```
             │ Tue 1 │ Wed 2 │ Thu 3 │ …     ← day columns min 84 px (hours) or 44 px (%), label column min 96 px
Laser Cut    │ +5 h  │⚠2.3 h over│ full │     cells 32 px tall, 4 px radius, 4 px gaps, 12 px text
Assembly     │ +1 h  │ +6 h  │ +8 h  │     fill bar inside each cell at 30 % opacity, width = booked / capacity
```

**Jobs board**

```
┌ Waiting for materials 3 ┐┌ Ready 5 ┐┌ In progress 4 ┐┌ Done 2 ┐   columns min 170 px, 8 px gap, 10 px radius, muted tint, 6 px padding
│ URGENT                  ││ HIGH    ││ …             ││        │   band labels 10 px uppercase
│ ┌─────────────────────┐ ││         ││ ┌───────────┐ ││        │
│ │ 4430                │ ││         ││ │ 4411      │ ││        │   cards: 8 px radius, card surface, hairline shadow
│ │ Customer · due Fri 11│ ││         ││ │ ▬▬▬▬▭▭    │ ││        │   progress bar 6 px
│ │ Boards ETA Mon 14   │ ││         ││ └───────────┘ ││        │
│ └─────────────────────┘ ││         ││               ││        │
```

**Job graph**

```
 [○ Boards  ETA Fri 11]─────────────────▶┌ Cabinet (sub-assembly) ───────────────────────────────┐
 [◷ Hinges ETA Wed 16]─ ─ ─ ─ ─ ─ ─ ─ ─ ▶│ [Laser Cut       ] ━━▶ [Assembly        ] ━━▶ [Finish ]│  nodes 156 × 44, 8 px radius
                                         │  Tue 8 · Laser · 2 h    Wed 9 · Bench · 3 h            │  columns 188 px apart, rows 54 px
                                         │  (node text: {date} · {station} · {h} h; links carry no labels)│
                                           └──────────────────────────────────────────────┘  heavy 2.5 px line = finishing path
```

**Job creation card (in a chat answer)**

```
 (✦)  Which customer is it for? (also missing: due)
      ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  2 px primary-50 % border, 14 px radius
      ┃ New job · Hale kitchen                                        ( 2 to go )   ┃  semibold title, outline badge
      ┃ ┌ Job name * ✓ ───────────────────────────────────────────────────────────┐ ┃  each field in a 10 px-radius box
      ┃ │ [Hale kitchen                                                         ] │ ┃  input 32 px
      ┃ └─────────────────────────────────────────────────────────────────────────┘ ┃
      ┃ ┌ Customer * ─────────────────────────── (primary 5 % fill + ring: missing)┐ ┃
      ┃ │ [Search {ERP} customers                                               ] │ ┃
      ┃ │ (Customer A) (Customer B) (Customer C) …                                │ ┃  up to 6 round chips
      ┃ └─────────────────────────────────────────────────────────────────────────┘ ┃
      ┃ ┌ Required by * ──────────────────────────────────────────────────────────┐ ┃
      ┃ │ [dd/mm/yyyy]  (Wed 16 Dec · earliest possible) (Fri 18 Dec · end of next week) (Mon 21 Dec · in 2 weeks) │
      ┃ └─────────────────────────────────────────────────────────────────────────┘ ┃
      ┃ ┌ Priority ─ (Low) (■Medium■) (High) (Urgent) ────────────────────────────┐ ┃
      ┃ ┌ Notes ─ [optional] ─────────────────────────────────────────────────────┐ ┃
      ┃ ┌ Steps ─────────────────────────────────────────────────────── (1 px ring)┐ ┃
      ┃ │ Start from (■Kitchen · 3 steps · BOM■) (Closest past job · Job 4402) (Start empty)   [🔖 Save as template] │
      ┃ │ Steps* · from the Kitchen template (its BOM comes with Create)  Total 11 h │ ┃
      ┃ │ ┌──────────────────────────────────────────────────────────────────────┐ │ ┃  rows: 8 px radius, muted 40 % fill
      ┃ │ │ 1. [CNC ▾] [2  ] h [Auto: Lee ▾]  Tue, 8 Dec              [↑][↓][✕] │ │ ┃
      ┃ │ │    After (none (in parallel))                                         │ │ ┃
      ┃ │ │ 2. [Edging ▾] [3 ] h [Sam · 6 h free ▾]  Wed, 9 Dec       [↑][↓][✕] │ │ ┃
      ┃ │ │    After (■1. CNC■) (none (in parallel))                              │ │ ┃
      ┃ │ │    Read: "then 3 h edging" → Edging 3 h                               │ │ ┃
      ┃ │ └──────────────────────────────────────────────────────────────────────┘ │ ┃
      ┃ │ (+ Add step)                                                             │ ┃
      ┃ └─────────────────────────────────────────────────────────────────────────┘ ┃
      ┃ [📅 Check capacity & create]  Discard   Answer here, by voice, or tap a suggestion ┃
      ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
```

### 12.2 Colours

| Role | Light | Dark | Used for |
|---|---|---|---|
| Page background | #F9FAFB | #0D0D0F | the page, KPI tiles, inputs inside widgets |
| Surface (card) | #FFFFFF | #18181B | header, chat header, composer, widget frames, cards, graph nodes |
| Text | #18181B | #FAFAFA | body text |
| Muted surface | #F0F0F1 | #27272A | load cells, progress tracks, weekend columns, tab list |
| Muted text | #54545E | #B6B6C1 | subtitles, captions, hints, table heads |
| Secondary / hover | #F4F4F5 | #27272A | secondary buttons, row hover |
| Primary | #18181B | #E4E4E7 | primary buttons, user bubble, app mark, selected chips |
| Text on primary | #FAFAFA | #18181B | |
| Border and input border | #E4E4E7 | white at 10 % / 15 % | hairlines |
| Focus | outline in the text colour | | |
| Overlay surface (menus, palette, toasts) | #18181B with #FAFAFA text | #E4E4E7 with #18181B text | inverted against the page |
| Tooltip | text colour background, page-colour text | | |
| OK (on track, done) | #0FA05C | #3BB974 | |
| Warning (in progress, near full, out of date) | #ED990E | #F5AE39 | |
| Bad (late, over, error) | #E62C2C | #FF645F | |
| Destructive (Urgent badge, listening mic, invalid field) | #E7000B | #FF6467 | a second red |

**Opacity tints** are used for state: primary at 5–10 % means proposed, picked or today; status colours at 15 % are chip and banner fills; at 5 % they are card washes; at 50 % they are card borders.

**What carries colour, surface by surface**

| Surface | Encoding |
|---|---|
| Gantt bar | scheduled OK fill, white text · in progress warning fill + stripes, near-black text · late bad fill + ⚠ · on hold muted-text fill, page-colour text, pause icon (hatched for a hold set on the board; 2 px bad outline when also late) · proposed primary at 70 % with a 2 px dashed primary border · pushed over capacity 2 px dashed bad border · out of order 4 px bad inner edge on the left + shuffle icon · lifted 25 % opacity |
| Gantt lane | weekend muted at 60 % · today column primary 5 % fill and 50 % border · tentative hatch · horizon 2 px dashed line in muted text at 70 % (80 % on Load) · due line 2 px bad · proposed row primary 5 % |
| Gantt links | normal 1 px muted text · out of order 1.5 px dashed (3 2) bad, red arrowhead |
| Material marker | package icon in text colour · late: bad, with a dotted bad connector |
| Load cell | muted base (weekend at 40 %) · fill bar at 30 %: OK up to 85 % booked, warning above, primary when uncapped · over: no bar, bad at 15 % fill, semibold bad text + ⚠ · room text muted · highlighted 2 px primary ring |
| Graph node | normal 1 px muted-text border at 50 % · finishing path 2.5 px text-colour border · late 2 px bad border, bad text, "⚠" · folded dashed border, muted text · done 55 % opacity + "✓" · picked 2 px primary ring, 2 px offset · drop target dashed primary outline |
| Graph edge | finishing path 2.5 px text colour · added 2 px primary dashed (6 4) · late bad · in dependency-edit mode, arrows set by the product structure or process order dashed (3 3) · other (material links included) 1.2 px muted text at 70 % · removed 1.4 px bad at 70 % dashed (2 4) |
| Needs-you card icon | critical bad warning triangle · warning clock · info "i" in muted text · resolved OK check-circle, card at 70 % opacity |
| Status dots | working OK pulsing (people) or warning pulsing (operations) · assigned warning · done OK · blocked or over budget bad · idle muted text at 40 % |
| Material chip | Needed: dashed muted border, muted text · Ordered: muted fill · Received: OK at 15 % fill, OK text. Never red. |
| Out of date | footer text in warning · action button warning border + warning triangle + "Out of date" |
| Proposal card | pending 2 px dashed primary at 60 % · confirmed 2 px OK at 50 % · other 2 px muted · withdrawn 60 % opacity with a warning "⚠" line |
| Plan card | preview 2 px primary at 50 % · applied OK at 50 % · refused bad at 50 % · simulated muted dashed |
| Fit card | feasible OK at 50 % border, OK 5 % wash, calendar-check icon · not feasible bad equivalents, calendar-x icon |
| KPI tile | bad: bad text + warning triangle · warning: warning text + clock · 0 always neutral |
| Progress bar | muted track, OK fill, bad when late or over budget |
| Activity status | error bad · proposed primary · undone muted, struck through · OK OK |
| Changed rows | 3 px primary left rule, 8 px inset · removed struck through, muted · old value struck through, muted |
| Preview lines | OK / warning text · bad medium-weight bad text · muted |
| Connection banner | lost warning 15 % + spinner · back OK 15 % |

**Patterns**
- **Stripes** (in progress): 45° (rising) lines, 3 px of black at 18 % every 7 px.
- **Hatch** (tentative days): 45° (falling) lines, 1.5 px of muted text at 28 % every 6.5 px.
- **Hold hatch** (on-hold bars): 45° lines, 2 px of page colour at 55 % every 6 px.

### 12.3 Type
- No web font: the operating system's sans-serif stack (San Francisco, Segoe UI, Roboto …). Monospace only in parts of the Activity and Context tabs.
- **Scale:** 12 px / 16 line (captions, meta, table heads, chips) and 14 px / 20 line (body) carry almost everything. Also: 16 px (app title, card titles), 20 px / 28 line (KPI value), 11 px (graph group labels, badges), 10 px (band labels, firm-until label, activity source), 8 px uppercase (weekend tag).
- **Weights:** 400, 500 (titles in rows, bar labels), 600 (app title, widget titles, KPI values, section labels). Bold (700) appears only on the start and finish days in a fit card and in graph drag readouts.
- Assistant text is 14 px with a 1.625 line height.
- Numbers use tabular figures wherever they line up.
- Section labels in the Context tab are uppercase.

### 12.4 Sizes and spacing
- 4 px base grid.
- **Shell:** header 8 px / 16 px padding, 12 px gap; app mark 32 px square, 10 px radius, primary fill, 16 px sparkle icon. Tab bar 8 px / 12 px padding, tab list 40 px tall. Chat header 8 px / 12 px padding.
- **Board:** 12 px padding, 12 px gap; two columns, half-width tiles from 1280 px. Loading and error placeholders 160 px tall, 14 px radius.
- **Widget frame:** 12 px padding, header row 8 px below.
- **Chat:** thread 16 px padding, 16 px between messages; assistant row 8 px gap, 8 px between its parts; composer 12 px padding, 8 px gap; chat list max 288 px tall, rows 40 px; catch-up list max 160 px tall.
- **Inbox:** 12 px padding, 12 px between groups, 6 px between cards.
- **Activity:** rows 6 px vertical padding with dividers. **Context:** 16 px between sections.
- **Gantt:** label column 150 px; 24 px per bar, so a one-bar lane is 26 px, and a row grows to fit its labels; bars 20 px; minimum width 520 px; first 10 rows shown before "Show all".
- **Load:** see wireframe; minimum width 420 px.
- **Staff by station:** day columns min 70 px; cells min 28 px; entries 32 px; minimum width 480 px.
- **KPIs:** 2 columns, 4 from 640 px; 8 px gap; tiles 10 px radius, 8 px padding, page-colour fill, 1 px border.
- **Jobs table:** full width, rows 4 px vertical padding with top hairlines; the Next column hides below 640 px.
- **Material rows:** three columns (104 px chip | flexible | auto), 12 px gap, 6 px vertical padding.
- **Job sheet:** rows 8 px radius, muted 40 % fill, 6 px padding, 6 px apart; the end of each row wraps under it when the sheet is under 480 px wide.
- **Hit targets:** 32 px; 40 px on touch screens (Gantt bars exempt; other exceptions in §10.2).
- **Inputs:** composer 36 px; inputs in widgets 32 px; job sheet and proposal editors 40 px; save-template field 28 px.
- **Buttons:** 32 px (small) is the common size; 36 px default; icon buttons 32–36 px; 28 px and 24 px in tight rows.

### 12.5 Shapes and depth
- **Radii:** 4 px (bars, cells, progress, small icon buttons, catch-up rows) · 6 px (menu items, legend swatches, load day headers) · 8 px (buttons, inputs, graph nodes, kanban cards, step rows) · 10 px (needs-you cards, KPI tiles, notes, kanban columns, tab list, app mark) · 14 px (widget frames, proposal, plan, form and fit cards, empty chat state) · 16 px (user bubble, 6 px tail corner) · fully round (badges, chips, dots, avatar).
- **Depth** comes from tone steps and hairlines: page → surface → muted tints. Shadows: a hairline shadow on widget frames, cards, kanban cards, graph nodes, outline buttons and inputs; a small shadow on the active tab; a medium shadow on menus; a large shadow on the palette dialog. The dialog backdrop is black at 50 %. The connection banner blurs what is behind it.
- **Borders that carry state are 2 px** (proposal, plan, form cards; proposed and pushed bars). Notes and inline previews have a 4 px left rule; changed rows 3 px.

### 12.6 Components
- **Buttons:** primary (filled primary), outline (page colour with a border and a hairline shadow), secondary (muted fill), ghost (no fill), link. Disabled at 50 % opacity. A suggested action is primary when it is the card's main action (with a ⚡ icon), ghost for Dismiss, otherwise outline. Inline it is 32 px tall and at most 45 % wide; stacked it grows and adds a second 12 px line with its effect, "Done" or "Out of date". Busy shows a spinner, used shows a check, out of date shows a warning triangle. A disabled button with a reason shows the reason as a tooltip.
- **Mic button:** outline; while listening it turns destructive red and pulses.
- **Badges:** fully round, 12 px medium text, 2 px / 8 px padding. "Urgent" is destructive red, 20 px tall, with 4 px side padding. The Needs-you count is secondary, 16 px tall, with 4 px side padding. Proposal and plan status: primary while pending, else secondary.
- **Chips:** fully round, 1 px border, 12 px text, 28–32 px tall, 8–10 px side padding. Selected chips are filled primary, except "after" chips on the job sheet, which are a primary 10 % tint with a primary border when a person set them, and dashed when the product structure or process order set them. Material state chips are 24 px tall.
- **Catch-up labels** ("No floor fix", "Recommended", …) are small outline chips, 10 px text.
- **Tabs:** a muted pill list with 3 px padding and 10 px radius; the active tab is page-coloured with a small shadow (in dark: white at 4.5 % with an input-coloured border); each tab has a 14 px icon. Tabs activate on Enter or Space, not on arrow focus.
- **Tooltips:** 8 px radius, text-colour background, 12 px page-colour text, 6 px / 12 px padding, 10 px arrow; they open after 200 ms.
- **Toasts:** inverted overlay surface, 10 px radius, 16 px icons (check, info, warning, error, spinner), action button 32 px. Top right, 64 px from the top and 16 px from the right.
- **Command palette:** a centred dialog on the inverted surface, input row 48 px, grouped list.
- **Skeleton:** pulsing secondary fill, 14 px radius.
- **Inline preview:** 4 px left rule in primary at 60 % (50 % on the preview inside a chat reply), muted 40 % fill, 8 px / 12 px padding, right corners 10 px; 14 px semibold title; Apply is a small primary button; "Done · Undo" in OK with a link-style Undo.
- **Note in an answer:** 10 px radius, 4 px left rule, 6 px / 12 px padding, 14 px text; warning (warning rule, 10 % warning fill) or plain (primary 40 % rule, muted fill).
- **Tabs inside an answer:** small 32 px buttons, 12 px text; secondary when active, ghost otherwise.
- **Context-cleared divider:** hairlines either side of 12 px muted text.
- **Empty chat:** 14 px radius, 1 px dashed border, 16 px padding, example chips inside.
- **Rows:** hover uses the secondary fill; row menus appear on hover or keyboard focus. The current chat in the list has a muted fill.

### 12.7 Icons
- One line-icon set, 16 px by default, 14 px in tabs and rows, 12 px in tight places, 20 px on fit cards.
- **Icons with meaning:** warning triangle (late, over, critical), clock (warning), info, check and check-circle (done, resolved), pause (on hold), shuffle (out of order), package (material arrival), lightning (suggested or primary action), spinner (busy), calendar-check and calendar-x (fit), vertical grip (drag), sparkle (app mark and assistant avatar), mic, speaker (read aloud), send.
- **Control icons:** pencil (Edit steps), horizontal dots ("…" and "⋯" menus), chevron down (expand), pin, maximise / minimise (Full / Half width), close ✕, plus (Add step, Add view), arrow up / down (move a row), bookmark-plus (Save as template), command key (palette), refresh (Re-check ERP), eraser (Clear context), chat bubbles (chat list, New chat), bin (delete chat), and one icon per tab (Board: grid; Needs you: radio waves, in red; Activity: history; Context: brain).
- **Text glyphs with meaning:** ⚠ ✓ ✕ ✎ ▶ − +.

### 12.8 Motion
- Menus and tooltips fade and zoom in (95 %) over 150 ms; the palette dialog over 200 ms. New Needs-you cards fade and slide down 4 px.
- Spinners for busy states; pulse for skeletons, the listening mic and "working" dots.
- Expand chevrons rotate 180°. Chips and KPI tiles fade their colour on hover.
- The chat scrolls smoothly to new messages.
- Motion does not change when the operating system asks for reduced motion.
