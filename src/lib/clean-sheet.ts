import type { MatchEvent } from "./game";

/** A goalkeeper or defender must play 60 minutes without conceding while on the pitch. */
export function earnsLiveCleanSheet(events: readonly MatchEvent[], clubId: string, enteredAt: number, leftAt: number) {
  if (leftAt - enteredAt < 60) return false;
  return !events.some(event => event.type === "goal" && event.clubId !== null && event.clubId !== clubId
    && event.minute >= enteredAt && event.minute <= leftAt);
}
