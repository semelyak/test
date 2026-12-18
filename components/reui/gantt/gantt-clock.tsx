/**
 * The gantt's "now". ReUI reads the system clock; an app replaying a fixed
 * date (like a demo pinned to a shop's data date) swaps it here once.
 * Local addition to the vendored ReUI source.
 */
let clock: () => Date = () => new Date()

export const ganttNow = () => clock()

export function setGanttClock(next: () => Date) {
  clock = next
}
