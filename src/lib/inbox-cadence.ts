export type InboxCadence = "Daily" | "Weekly" | "Decisions only";

/** Routine internal briefings can be reduced without suppressing live decisions. */
export function showRoutineBriefing(date: string, cadence: InboxCadence, priority: string, urgent = false) {
  if (urgent || priority !== "Update") return true;
  if (cadence === "Decisions only") return false;
  if (cadence === "Weekly") return new Date(`${date}T12:00:00Z`).getUTCDay() === 1;
  return true;
}
