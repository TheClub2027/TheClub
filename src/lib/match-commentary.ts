import type { MatchEvent } from "./game";

/** Order linked incidents within a minute without changing the saved event log.
 * The engine also sorts incidents by importance, so a goal can precede its shot
 * in the archive. Unlinked incidents retain their recorded order.
 */
export function orderCommentaryEvents(events: readonly MatchEvent[]): MatchEvent[] {
  const groups = new Map<number, MatchEvent[]>();
  for (const event of events) {
    const group = groups.get(event.minute) ?? [];
    group.push(event);
    groups.set(event.minute, group);
  }
  const ordered: MatchEvent[] = [];
  for (const [, group] of [...groups].sort(([a], [b]) => a - b)) {
    const pending = [...group];
    const remaining = new Set(pending.map(event => event.id));
    // At 45′, interval decisions belong after the whistle. Full-time is
    // always the final incident at its timestamp.
    const phase = (event: MatchEvent) => event.type === "full-time" ? 3
      : event.type === "half-time" ? 1
      : event.minute === 45 && (event.type === "tactical-change" || event.type === "substitution") ? 2 : 0;
    while (pending.length) {
      const index = pending.findIndex(event => {
        const dependencies = [event.shotActionId, event.sourceActionId, event.sourceEventId];
        return !dependencies.some(id => id !== event.id && id !== undefined && remaining.has(id))
          && !pending.some(other => phase(other) < phase(event));
      });
      // Malformed legacy saves can contain cycles or duplicate IDs. Keep them
      // visible in recorded order instead of dropping incidents.
      const [event] = pending.splice(index < 0 ? 0 : index, 1);
      remaining.delete(event.id);
      ordered.push(event);
    }
  }
  return ordered;
}

/** Expand the saved event narration using only the recorded passage of play. */
export function buildMatchCommentary(events: readonly MatchEvent[], clubName: (id: string | null) => string, homeId?: string) {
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
        deflected: "The effort is deflected", blocked: "A defender blocks the effort", missed: "The effort misses the target" }[event.shotOutcome];
      description = `${event.playerName}${event.isPenalty ? " takes the penalty" : " shoots"}. ${outcome}.`;
    } else if (event.type === "shot" && event.playerName && !description) {
      description = `${event.playerName} takes a shot for ${clubName(event.clubId)}.`;
    } else if (event.type === "pass" && previous?.type === "carry" && previous.clubId === event.clubId
      && previous.playerId === event.playerId && event.playerName && !description) {
      description = `${event.playerName} carries the ball before releasing the pass.`;
    }
    const contest = event.defensiveContest;
    if (contest && homeId && (event.type === "pass" || event.type === "carry")) {
      const forward = (contest.clubId === homeId) !== (event.minute > 45);
      const depth = forward ? contest.x : 100 - contest.x;
      if (depth >= 200 / 3) {
        const defender = contest.playerName || clubName(contest.clubId);
        const action = contest.won ? "wins it back high up the pitch" : "presses high but the ball gets past";
        description = (description ? description + " " : "") + defender + " " + action + ".";
      }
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

/** Evidence attached to a goal. Older saves may lack a linked shot. */
export function getGoalDetail(goal: MatchEvent, events: readonly MatchEvent[]) {
  if (goal.type !== "goal") return null;
  const shot = goal.shotActionId
    ? events.find(event => event.id === goal.shotActionId && event.type === "shot" && event.clubId === goal.clubId)
    : undefined;
  const xg = shot?.expectedGoals ?? goal.expectedGoals;
  return {
    assist: goal.assistPlayerName ?? null,
    penalty: Boolean(goal.isPenalty || shot?.isPenalty),
    xg: typeof xg === "number" && Number.isFinite(xg) && xg >= 0 && xg <= 1 ? xg : null,
  };
}
