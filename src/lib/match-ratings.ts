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
    if (event.type === "red-card") add(event.playerId, -.7);
    // The contest belongs to the defender even when attached to an
    // opponent's pass or carry. Count it once on the originating action.
    if (event.defensiveContest) {
      const contest = event.defensiveContest;
      add(contest.playerId, contest.won
        ? contest.kind === "interception" ? .055 : contest.kind === "tackle" ? .065 : .025
        : contest.kind === "tackle" ? -.02 : .005);
    }
    if (event.specialist?.block) add(event.specialist.block.playerId, .05);
    if (event.specialist?.claim) add(event.playerId, .035);
  }
  return changes;
}
