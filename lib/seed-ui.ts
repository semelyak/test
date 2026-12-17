import { fmtDay } from "./dates"
import type { CatchUpItem, LogEntry, ShopCard, ShopData } from "./types"

/** The open cards in Needs you when the prototype loads. */
export function seedCards(d: ShopData): ShopCard[] {
  return [
    {
      id: "c-risk-81114",
      type: "jobAtRisk",
      severity: "critical",
      title: "Job 81114 (Taranaki Farm Machinery) will miss its date",
      detail: `Required by ${fmtDay(d.jobs["81114"].due)}, but Tig Weld is scheduled ${fmtDay("2026-12-11")}.`,
      time: "3:08 am",
      actions: [
        {
          label: "Flag as Urgent (dates do not change)",
          primary: true,
          effect: "Sets Job 81114 to Urgent: 1 change · dates do not change",
          changes: [{ kind: "priority", jobId: "81114", priority: "urgent" }],
        },
        {
          label: "Tell the customer",
          simulated: "Told Taranaki Farm Machinery (simulated)",
        },
      ],
      widget: {
        type: "gantt",
        groupBy: "job",
        range: "twoWeeks",
        jobIds: ["81114"],
        window: { from: "2026-12-07", to: "2026-12-11" },
        title: "Job 81114 (Taranaki Farm Machinery) on the plan",
      },
    },
    {
      id: "c-mat-81102",
      type: "lateMaterial",
      severity: "critical",
      title: "Job 81102: Steel tube holds Brake Press past its due date",
      detail: `Steel tube lets Brake Press start ${fmtDay("2026-12-17")} at the earliest, so Job 81102 finishes ${fmtDay("2026-12-18")}; it is due ${fmtDay("2026-12-11")}.`,
      time: "4:41 am",
      nothingCanSave: `Nothing on the floor can bring this in by its due date (${fmtDay("2026-12-11")}): Steel tube arrives ${fmtDay("2026-12-17")}.`,
      actions: [
        {
          label: "Update Steel tube ETA",
          primary: true,
          effect: "Opens the job's materials list",
          pending: "Editing materials comes in Phase 2.",
        },
        {
          label: "Change due date",
          disabledReason: "Comes with due-date editing (SA-214)",
        },
        { label: "Dismiss", dismiss: true },
      ],
    },
    {
      id: "c-mat-81095",
      type: "lateMaterial",
      severity: "critical",
      title: "Job 81095: Boards holds Grind Deburr past its due date",
      detail: `Boards lets Grind Deburr start ${fmtDay("2026-12-22")} at the earliest, so Job 81095 finishes ${fmtDay("2026-12-23")}; it is due ${fmtDay("2026-12-09")}.`,
      time: "5:12 am",
      nothingCanSave: `Nothing on the floor can bring this in by its due date (${fmtDay("2026-12-09")}): Boards is not ordered yet; the plan assumes it by ${fmtDay("2026-12-22")}.`,
      actions: [
        {
          label: "Order Boards (set ETA)",
          primary: true,
          effect: "Opens the job's materials list",
          pending: "Editing materials comes in Phase 2.",
        },
        {
          label: "Change due date",
          disabledReason: "Comes with due-date editing (SA-214)",
        },
        { label: "Dismiss", dismiss: true },
      ],
    },
    {
      id: "c-risk-81097",
      type: "jobAtRisk",
      severity: "critical",
      title: "Job 81097 (Otago Ag Equipment) will miss its date",
      detail: `Required by ${fmtDay("2026-12-10")}, but Laser Cut is not scheduled yet.`,
      time: "6:00 am",
      actions: [
        {
          label: "Flag as Urgent (dates do not change)",
          primary: true,
          effect: "Sets Job 81097 to Urgent: 1 change · dates do not change",
          changes: [{ kind: "priority", jobId: "81097", priority: "urgent" }],
        },
        {
          label: "Tell the customer",
          simulated: "Told Otago Ag Equipment (simulated)",
        },
      ],
    },
    {
      id: "c-quality-81149",
      type: "quality",
      severity: "critical",
      title: "Quality issue on Job 81149: porosity in bracket welds",
      detail: "Raised by Grace Tuilagi.",
      time: "7:26 am",
      actions: [
        {
          label: "Put the operation on hold",
          primary: true,
          effect: "Puts Mig Weld (Job 81149) on hold: 1 change",
          changes: [{ kind: "hold", opId: "81149-2", reason: "Quality check" }],
        },
        { label: "Add a job note", pending: "Job notes come in Phase 2." },
      ],
      widget: {
        type: "gantt",
        groupBy: "job",
        range: "twoWeeks",
        jobIds: ["81149"],
        title: "Job 81149 (Wellington Switchgear Ltd) on the plan",
      },
    },
    {
      id: "c-over-powder",
      type: "overloaded",
      severity: "warning",
      title: `Powder Coating is overloaded on ${fmtDay("2026-12-08")}`,
      detail: "10.6 h booked against 8 h capacity (2.6 h over).",
      time: "7:40 am",
      actions: [
        {
          label: `Move work off ${fmtDay("2026-12-08")} (1 change)`,
          primary: true,
          effect: `Move Powder Coating (Job 81109) to ${fmtDay("2026-12-09")}: 1 change(s) · no job slips`,
          changes: [{ kind: "move", opId: "81109-1", to: "2026-12-09" }],
        },
        { label: "Dismiss", dismiss: true },
      ],
      widget: {
        type: "load",
        groupBy: "workCentre",
        range: "thisWeek",
        show: "free",
        showIdle: true,
        window: { from: "2026-12-08", to: "2026-12-14" },
        title: "Load by work centre",
      },
    },
    {
      id: "c-clock-hemi",
      type: "missedClockOff",
      severity: "warning",
      title: "Hemi Walker didn't clock off yesterday",
      detail:
        "Still clocked on to Brake Press for Job 81130 since 7:02 am. Usual finish is 4:30 pm.",
      time: "8:01 am",
      actions: [
        {
          label: "Clock off at 4:30 pm",
          primary: true,
          simulated: "Clocked Hemi Walker off at 4:30 pm",
        },
        {
          label: "Ask Hemi Walker by SMS",
          simulated: "Asked Hemi Walker by SMS (simulated)",
        },
      ],
    },
    {
      id: "c-customer-81150",
      type: "customerChange",
      severity: "warning",
      title: "Kiwi Coupling Systems asks to change Job 81150",
      detail: `Can it be ready by ${fmtDay("2026-12-18")} instead of ${fmtDay("2026-12-23")}?`,
      time: "8:15 am",
      actions: [
        {
          label: `Check if ${fmtDay("2026-12-18")} still works`,
          primary: true,
          pending: "Due-date checks come in Phase 2.",
        },
        {
          label: "Flag as Urgent (dates do not change)",
          changes: [{ kind: "priority", jobId: "81150", priority: "urgent" }],
        },
      ],
      widget: {
        type: "gantt",
        groupBy: "job",
        range: "twoWeeks",
        jobIds: ["81150"],
        window: { from: "2026-12-07", to: "2026-12-18" },
        title: "Job 81150 (Kiwi Coupling Systems) on the plan",
      },
    },
    {
      id: "c-agent-boards",
      type: "agentProposal",
      severity: "warning",
      title: "Purchasing bot proposes: Order Boards for Job 81095",
      detail: "12 pcs from Supplier A, ETA Mon 14 Dec.",
      time: "8:32 am",
      actions: [
        {
          label: "Approve",
          primary: true,
          simulated: "Approved: Order Boards for Job 81095",
        },
        { label: "Reject", dismiss: true },
      ],
    },
    {
      id: "c-dispatched-81088",
      type: "dispatched",
      severity: "info",
      title: "Job 81088 dispatched",
      detail: "Delivery docket 5521.",
      time: "9:05 am",
      actions: [],
    },
  ]
}

export function seedLog(): LogEntry[] {
  return [
    {
      id: "l5",
      source: "agent",
      agent: "purchasing-bot",
      command: "materials.order",
      status: "proposed",
      ms: 41,
      time: "08:32:10",
      summary: "Order Boards for Job 81095",
      result: "pending: waiting for a person",
    },
    {
      id: "l4",
      source: "shop",
      command: "event.raise",
      status: "ok",
      ms: 12,
      time: "07:40:02",
      summary: "Raised: Powder Coating is overloaded on Tue, 8 Dec",
    },
    {
      id: "l3",
      source: "assistant",
      command: "plan.recommend",
      status: "ok",
      ms: 820,
      time: "07:40:05",
      summary: "Recommended: Move Powder Coating (Job 81109) to Wed, 9 Dec",
    },
    {
      id: "l2",
      source: "click",
      command: "board.pin",
      status: "ok",
      ms: 18,
      time: "07:31:44",
      summary: "Pinned Gantt by job · next 2 weeks",
    },
    {
      id: "l1",
      source: "shop",
      command: "event.raise",
      status: "ok",
      ms: 9,
      time: "03:08:51",
      summary: "Raised: Job 81114 will miss its date",
    },
  ]
}

export function seedCatchUp(): CatchUpItem[] {
  return [
    {
      id: "cu1",
      label: "New card",
      text: "Job 81114 (Taranaki Farm Machinery) will miss its date",
      time: "3:08 am",
      cardId: "c-risk-81114",
    },
    {
      id: "cu2",
      label: "No floor fix",
      text: "Nothing on the floor helps Job 81102: Steel tube arrives Thu, 17 Dec",
      time: "4:41 am",
      cardId: "c-mat-81102",
    },
    {
      id: "cu3",
      label: "No floor fix",
      text: "Nothing on the floor helps Job 81095: Boards is not ordered yet",
      time: "5:12 am",
      cardId: "c-mat-81095",
    },
    {
      id: "cu4",
      label: "Recommended",
      text: "Recommended: Move Powder Coating (Job 81109) to Wed, 9 Dec",
      time: "7:40 am",
      cardId: "c-over-powder",
    },
    {
      id: "cu5",
      label: "Proposed",
      text: "Purchasing bot proposes: Order Boards for Job 81095",
      time: "8:32 am",
      cardId: "c-agent-boards",
    },
  ]
}
