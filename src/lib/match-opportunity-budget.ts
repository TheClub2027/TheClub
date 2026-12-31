/** Allocate one interval's attacking chance budget across its possession passages.
 * Each passage belongs to one side. The surrounding playback step may contain
 * multiple chronological windows, so the passage share must not duplicate the
 * per-90 opportunity baseline in every window. */
export function getMatchPassageOpportunityShare(passageCount: number) {
  return 1 / Math.max(1, Math.floor(Number.isFinite(passageCount) ? passageCount : 1));
}

/** Weight the two chronological windows by elapsed time. A one-minute step
 * contains only one window and still needs the full interval budget. */
export function getMatchWindowOpportunityWeight(windowMinutes: number, intervalMinutes: number) {
  if (!Number.isFinite(windowMinutes) || !Number.isFinite(intervalMinutes) || windowMinutes <= 0 || intervalMinutes <= 0) return 0;
  return Math.min(1, windowMinutes / intervalMinutes) * (intervalMinutes > 1 ? 2 : 1);
}
