import type { MatchEvent } from "./game";

/** Expand the saved event narration using only the recorded passage of play. */
export function buildMatchCommentary(events: readonly MatchEvent[], clubName: (id: string | null) => string) {
  const result = new Map<string, string>();
  const byId = new Map(events.map(event => [event.id, event]));
  let previous: MatchEvent | undefined;
  for (const event of events) {
    let description = event.description;
    if (event.type === "goal") {
      const source = event.shotActionId ? byId.get(event.shotActionId) : undefined;
      const setup = event.assistPlayerName;
      const penalty = event.isPenalty || source?.isPenalty;
      description = penalty
        ? `GOAL for ${clubName(event.clubId)}! ${event.playerName ?? "The scorer"} converts the penalty.`
        : `GOAL for ${clubName(event.clubId)}! ${event.playerName ?? "The scorer"} finds the net.`
          + (setup ? ` The final pass came from ${setup}.` : "");
    } else if (event.type === "shot" && event.playerName && event.shotOutcome) {
      const outcome = { goal: "The shot finds the net", saved: "The goalkeeper saves", rebound: "The goalkeeper parries it back into play",
        deflected: "The effort is deflected", missed: "The effort misses the target" }[event.shotOutcome];
      description = `${event.playerName}${event.isPenalty ? " takes the penalty" : " shoots"}. ${outcome}.`;
    } else if (event.type === "shot" && event.playerName && !description) {
      description = `${event.playerName} takes a shot for ${clubName(event.clubId)}.`;
    } else if (event.type === "pass" && previous?.type === "carry" && previous.clubId === event.clubId
      && previous.playerId === event.playerId && event.playerName && !description) {
      description = `${event.playerName} carries the ball before releasing the pass.`;
    }
    result.set(event.id, description || `${clubName(event.clubId)} · ${event.type.replaceAll("-", " ")}.`);
    previous = event;
  }
  return result;
}

/** Score after each incident, using goals in the order recorded by the engine. */
export function getCommentaryScores(events: readonly MatchEvent[], homeId: string, awayId: string) {
  const scores = new Map<string, { home: number; away: number }>();
  let home = 0, away = 0;
  for (const event of events) {
    if (event.type === "goal") {
      if (event.clubId === homeId) home++;
      else if (event.clubId === awayId) away++;
    }
    scores.set(event.id, { home, away });
  }
  return scores;
}

/** The latest recorded incident, including restarts, drives the broadcast headline. */
export function getLatestCommentaryEvent(events: readonly MatchEvent[]) {
  return [...events].reverse().find(event => !["pass", "carry"].includes(event.type)) ?? events.at(-1);
}
