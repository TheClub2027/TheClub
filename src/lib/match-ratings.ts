import type { MatchEvent } from "./game";

/** Performance changes from recorded actions, in rating points. */
export function getMatchRatingChanges(events: readonly MatchEvent[]) {
  const changes = new Map<string, number>();
  const add = (id: string | undefined, value: number) => {
    if (id) changes.set(id, (changes.get(id) ?? 0) + value);
  };
  for (const event of events) {
    if (event.type === "pass" && event.passOutcome === "completed") add(event.playerId, .008);
    if (event.type === "pass" && event.passOutcome && event.passOutcome !== "completed") add(event.playerId, -.025);
    if (event.type === "shot" && event.shotOutcome !== "goal") add(event.playerId, event.shotOutcome === "saved" || event.shotOutcome === "rebound" ? .025 : -.015);
    if (event.type === "save") add(event.playerId, .09);
    if (event.type === "goal") { add(event.playerId, .75); add(event.assistPlayerId, .35); }
    if (event.type === "yellow-card") add(event.playerId, -.3);
    if (event.type === "foul") add(event.playerId, -.035);
    if (event.type === "offside") add(event.playerId, -.04);
  }
  return changes;
}
