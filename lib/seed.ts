import { addWorkingDays, TODAY, type ISODate } from "./dates"
import type {
  Job,
  Material,
  Operation,
  Person,
  ShopData,
  WorkCentre,
} from "./types"

/**
 * Mock shop data, modelled on the client's screenshots
 * (ERP "Empower.Core", NZ customers, jobs 81xxx). Today is Mon 7 Dec 2026.
 */

export const ERP_NAME = "Empower.Core"

export const workCentres: WorkCentre[] = [
  { id: "laser", name: "Laser Cut", capacity: 24 },
  { id: "brake", name: "Brake Press", capacity: 16 },
  { id: "mig", name: "Mig Weld", capacity: 16 },
  { id: "tig", name: "Tig Weld", capacity: 16 },
  { id: "powder", name: "Powder Coating", capacity: 8 },
  { id: "grind", name: "Grind Deburr", capacity: 16 },
  { id: "assembly", name: "Assembly", capacity: 24 },
]

export const people: Person[] = [
  {
    id: "aroha",
    name: "Aroha Ngata",
    capacity: 8,
    stations: ["laser", "powder"],
  },
  { id: "ben", name: "Ben Carter", capacity: 8, stations: ["brake", "mig"] },
  {
    id: "chloe",
    name: "Chloe Patel",
    capacity: 8,
    stations: ["tig", "mig", "grind"],
  },
  { id: "dev", name: "Dev Sharma", capacity: 8, stations: ["laser", "brake"] },
  {
    id: "ella",
    name: "Ella Morgan",
    capacity: 8,
    stations: ["powder", "laser", "assembly"],
  },
  {
    id: "finn",
    name: "Finn O'Brien",
    capacity: 8,
    stations: ["powder", "grind", "assembly"],
  },
  {
    id: "grace",
    name: "Grace Tuilagi",
    capacity: 8,
    stations: ["mig", "tig", "grind"],
  },
  {
    id: "hemi",
    name: "Hemi Walker",
    capacity: 8,
    stations: ["brake", "assembly", "laser"],
  },
]

export const customers = [
  "Southern Trailers Ltd",
  "Kiwi Coupling Systems",
  "Otago Ag Equipment",
  "Internal Stock",
  "Bay Engineering Supplies",
  "Taranaki Farm Machinery",
  "Wellington Switchgear Ltd",
  "Waikato Hydraulics",
  "Northland Marine Fabrication",
]

const D = (n: number): ISODate => `2026-12-${String(n).padStart(2, "0")}`

type OpInput = [
  id: string,
  name: string,
  station: string,
  person: string | undefined,
  hours: number,
  day: number | undefined,
  extra?: Partial<Operation>,
]

const jobs: Job[] = []
const ops: Operation[] = []

function job(
  id: string,
  customer: string,
  due: ISODate,
  priority: Job["priority"],
  list: OpInput[]
) {
  jobs.push({ id, customer, due, priority, seq: jobs.length })
  for (const [opId, name, station, person, hours, day, extra] of list) {
    ops.push({
      id: `${id}-${opId}`,
      jobId: id,
      name,
      station,
      personId: person,
      hours,
      bookings: day ? [{ day: D(day), hours }] : [],
      actual: 0,
      budget: hours,
      state: "not_started",
      after: [],
      ...extra,
      ...(extra?.after ? { after: extra.after.map((a) => `${id}-${a}`) } : {}),
    })
  }
}

/* Jobs visible on the Gantt (as in the screenshots) */
job("81126", "Southern Trailers Ltd", D(8), "medium", [
  ["2", "Powder Coating", "powder", "finn", 3, 7, { after: ["1"] }],
  ["1", "Grind Deburr", "grind", undefined, 2, undefined],
])
job("81114", "Taranaki Farm Machinery", D(8), "high", [
  ["1", "Brake Press", "brake", "ben", 4, 10, { state: "on_hold" }],
  ["2", "Tig Weld", "tig", "chloe", 5, 11, { after: ["1"] }],
])
job("81132", "Wellington Switchgear Ltd", D(8), "high", [
  ["2", "Mig Weld", "mig", "ben", 5, 11, { after: ["1"] }],
  ["1", "Brake Press", "brake", "dev", 6, 18],
])
job("81130", "Waikato Hydraulics", D(11), "medium", [
  ["1", "Brake Press", "brake", "hemi", 3, 8, { state: "on_hold" }],
  ["2", "Powder Coating", "powder", "ella", 2.6, 8, { after: ["1"] }],
])
job("81149", "Wellington Switchgear Ltd", D(15), "medium", [
  ["5", "Powder Coating", "powder", "finn", 2.8, 8, { after: ["4"] }],
  ["1", "Laser Cut", "laser", "dev", 3, 8],
  ["2", "Mig Weld", "mig", "grace", 4, 11, { after: ["1"] }],
  ["3", "Brake Press", "brake", "ben", 3, 15, { after: ["2"] }],
  ["4", "Grind Deburr", "grind", "chloe", 2, 15, { after: ["3"] }],
])
job("81120", "Kiwi Coupling Systems", D(11), "medium", [
  ["1", "Powder Coating", "powder", "aroha", 2.6, 8],
])
job("81155 B", "Taranaki Farm Machinery", D(14), "medium", [
  ["1", "Brake Press", "brake", "hemi", 4, 9],
  ["2", "Tig Weld", "tig", "grace", 4, 10, { after: ["1"] }],
])
job("81109", "Southern Trailers Ltd", D(15), "low", [
  ["1", "Powder Coating", "powder", "aroha", 2.6, 8],
  ["2", "Brake Press", "brake", "dev", 3, 15, { after: ["1"] }],
])
job("81144", "Southern Trailers Ltd", D(16), "medium", [
  ["1", "Tig Weld", "tig", "chloe", 4, 9],
])
job("81117", "Northland Marine Fabrication", D(17), "low", [
  ["1", "Brake Press", "brake", "hemi", 4, 17],
])
job("81161", "Bay Engineering Supplies", D(18), "medium", [
  ["1", "Laser Cut", "laser", "aroha", 4, 9],
])
job("81150", "Kiwi Coupling Systems", D(23), "medium", [
  ["1", "Laser Cut", "laser", "aroha", 2, 8],
])
job("81158", "Internal Stock", D(23), "low", [
  ["1", "Assembly", "assembly", undefined, 4.8, 7],
  ["2", "Assembly", "assembly", undefined, 1.2, 10],
  ["3", "Assembly", "assembly", undefined, 10.5, 11],
])

/*
 * A lived-in shop: what already happened and what's under way. Earlier steps of
 * jobs on the board are finished (last week), some work is in progress today,
 * and a few jobs run across both weeks with multi-day steps. None of it moves
 * the existing scheduled steps, puts anyone over capacity or makes a job late,
 * so the board's story (late jobs, overload, Aroha's cover plan) stays the same.
 */
const done = (actual: number): Partial<Operation> => ({ state: "done", actual })
const started = (actual: number): Partial<Operation> => ({
  state: "in_progress",
  actual,
})
const span = (...b: [number, number][]): Partial<Operation> => ({
  bookings: b.map(([day, hours]) => ({ day: D(day), hours })),
})
/** Finished steps that came before what's on the board now. */
function history(id: string, list: OpInput[]) {
  const j = jobs.find((x) => x.id === id)!
  const before = ops.length
  job(j.id, j.customer, j.due, j.priority, list)
  jobs.pop() // the job already exists; only its earlier steps are new
  for (const o of ops.slice(before)) o.jobId = j.id
}
history("81114", [["0", "Laser Cut", "laser", "dev", 3, 2, done(2.8)]])
history("81132", [["0", "Laser Cut", "laser", "hemi", 4, 3, done(3.6)]])
history("81130", [["0", "Laser Cut", "laser", "dev", 2.5, 1, done(2.5)]])
history("81120", [
  ["a", "Laser Cut", "laser", "aroha", 2, 2, done(1.9)],
  ["b", "Brake Press", "brake", "ben", 3, 3, done(2.7)],
])
history("81155 B", [["0", "Laser Cut", "laser", "hemi", 3, 4, done(3)]])
history("81109", [
  ["a", "Laser Cut", "laser", "ella", 2, 1, done(2)],
  [
    "b",
    "Mig Weld",
    "mig",
    "grace",
    3,
    3,
    { ...done(2.9), ...span([3, 1.5], [4, 1.5]) },
  ],
])
history("81144", [
  ["a", "Brake Press", "brake", "dev", 3, 2, done(2.6)],
  ["b", "Mig Weld", "mig", "ben", 4, 4, done(3.8)],
])
history("81132", [["g", "Grind Deburr", "grind", "grace", 3, 7, started(1.4)]])

/* Jobs that run across both weeks: done → in progress → scheduled. */
job("81162", "Otago Ag Equipment", D(18), "high", [
  [
    "1",
    "Laser Cut",
    "laser",
    "dev",
    6,
    3,
    { ...done(5.6), ...span([3, 3], [4, 3]) },
  ],
  ["2", "Brake Press", "brake", "ben", 5, 7, { ...started(2.5), after: ["1"] }],
  [
    "3",
    "Mig Weld",
    "mig",
    "grace",
    6,
    8,
    { ...span([8, 3], [9, 3]), after: ["2"] },
  ],
  ["4", "Powder Coating", "powder", "ella", 3, 14, { after: ["3"] }],
  ["5", "Assembly", "assembly", "hemi", 4, 15, { after: ["4"] }],
])
job("81163", "Northland Marine Fabrication", D(21), "medium", [
  ["1", "Laser Cut", "laser", "aroha", 4, 2, done(3.7)],
  [
    "2",
    "Tig Weld",
    "tig",
    "chloe",
    8,
    7,
    { ...started(3), ...span([7, 4], [8, 4]), after: ["1"] },
  ],
  ["3", "Grind Deburr", "grind", "finn", 3, 10, { after: ["2"] }],
  ["4", "Powder Coating", "powder", "ella", 3, 16, { after: ["3"] }],
])
job("81164", "Bay Engineering Supplies", D(22), "low", [
  ["1", "Laser Cut", "laser", "hemi", 5, 14, span([14, 2.5], [15, 2.5])],
  ["2", "Brake Press", "brake", "dev", 4, 16, { after: ["1"] }],
  [
    "3",
    "Mig Weld",
    "mig",
    "ben",
    6,
    17,
    { ...span([17, 3], [18, 3]), after: ["2"] },
  ],
  ["4", "Assembly", "assembly", "finn", 4, 21, { after: ["3"] }],
])

/* Backlog: jobs whose steps are not scheduled yet (drives "Unscheduled ops") */
const backlogPatterns: [string, string][][] = [
  [
    ["Laser Cut", "laser"],
    ["Brake Press", "brake"],
    ["Mig Weld", "mig"],
    ["Powder Coating", "powder"],
  ],
  [
    ["Laser Cut", "laser"],
    ["Grind Deburr", "grind"],
    ["Tig Weld", "tig"],
    ["Assembly", "assembly"],
  ],
  [
    ["Brake Press", "brake"],
    ["Mig Weld", "mig"],
    ["Grind Deburr", "grind"],
    ["Assembly", "assembly"],
  ],
]
const backlog: [string, string, ISODate][] = [
  ["81095", "Bay Engineering Supplies", D(9)],
  ["81097", "Otago Ag Equipment", D(10)],
  ["81102", "Otago Ag Equipment", D(11)],
  ["81091", "Waikato Hydraulics", D(11)],
  ["81138", "Southern Trailers Ltd", D(16)],
  ["81139", "Kiwi Coupling Systems", D(17)],
  ["81140", "Otago Ag Equipment", D(18)],
  ["81141", "Northland Marine Fabrication", D(21)],
  ["81142", "Taranaki Farm Machinery", D(22)],
  ["81143", "Internal Stock", D(23)],
  ["81145", "Bay Engineering Supplies", D(24)],
  ["81146", "Wellington Switchgear Ltd", D(28)],
  ["81147", "Waikato Hydraulics", D(29)],
  ["81148", "Southern Trailers Ltd", D(30)],
  ["81151", "Kiwi Coupling Systems", D(31)],
  ["81152", "Otago Ag Equipment", "2027-01-05"],
  ["81153", "Northland Marine Fabrication", "2027-01-07"],
  ["81154", "Taranaki Farm Machinery", "2027-01-08"],
  ["81156", "Internal Stock", "2027-01-12"],
  ["81157", "Bay Engineering Supplies", "2027-01-14"],
  ["81159", "Wellington Switchgear Ltd", "2027-01-19"],
  ["81160", "Waikato Hydraulics", "2027-01-22"],
]
backlog.forEach(([id, customer, due], i) => {
  const pattern = backlogPatterns[i % backlogPatterns.length]
  job(
    id,
    customer,
    due,
    "medium",
    pattern.map(([name, station], k) => [
      String(k + 1),
      name,
      station,
      undefined,
      [2, 3.5, 4, 1.5, 5, 2.5][(i + k) % 6],
      undefined,
      k > 0 ? { after: [String(k)] } : undefined,
    ])
  )
})

const materials: Material[] = [
  {
    id: "m1",
    jobId: "81114",
    name: "Hinges",
    qty: 24,
    unit: "pcs",
    state: "ordered",
    eta: D(8),
    opId: "81114-1",
    supplier: "Supplier A",
  },
  {
    id: "m2",
    jobId: "81102",
    name: "Steel tube",
    qty: 40,
    unit: "m",
    state: "ordered",
    eta: D(17),
    opId: "81102-1",
    supplier: "Supplier B",
  },
  {
    id: "m3",
    jobId: "81095",
    name: "Boards",
    qty: 12,
    unit: "pcs",
    state: "needed",
    opId: "81095-2",
  },
  {
    id: "m4",
    jobId: "81149",
    name: "Brackets",
    qty: 8,
    unit: "pcs",
    state: "received",
    opId: "81149-1",
  },
]

export function seedData(): ShopData {
  return {
    people,
    workCentres,
    jobs: Object.fromEntries(jobs.map((j) => [j.id, { ...j }])),
    ops: Object.fromEntries(
      ops.map((o) => [o.id, { ...o, bookings: [...o.bookings] }])
    ),
    materials: materials.map((m) => ({ ...m })),
    absences: [],
  }
}

export const tomorrow = addWorkingDays(TODAY, 1)
