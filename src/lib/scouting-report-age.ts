export function scoutingReportAge(availableDate: string | undefined, today: string) {
  if (!availableDate) return { days: null, stale: true, label: "Date unknown · refresh recommended" };
  const elapsed = (Date.parse(today + "T12:00:00Z") - Date.parse(availableDate + "T12:00:00Z")) / 86400000;
  if (!Number.isFinite(elapsed)) return { days: null, stale: true, label: "Date unknown · refresh recommended" };
  const days = Math.max(0, Math.round(elapsed));
  return { days, stale: days >= 90, label: days >= 90 ? "Outdated · " + days + " days old" : "Filed " + days + " days ago" };
}
