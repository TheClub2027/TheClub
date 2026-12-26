/** A saved or blocked attempt may cross the goal line instead of being gathered.
 * The caller supplies a seeded draw so the restart is reproducible. */
export function isCornerFromShot(outcome: string | undefined, draw: number) {
  if (outcome === "deflected") return true;
  if (outcome === "blocked") return draw < .24;
  if (outcome === "saved") return draw < .12;
  return false;
}
