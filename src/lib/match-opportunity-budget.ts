/** Allocate one interval's attacking chance budget across its possession passages.
 * Each passage belongs to one side. The surrounding playback step may contain
 * multiple chronological windows, so the passage share must not duplicate the
 * per-90 opportunity baseline in every window. */
export function getMatchPassageOpportunityShare(passageCount: number) {
  return 1 / Math.max(1, Math.floor(Number.isFinite(passageCount) ? passageCount : 1));
}
