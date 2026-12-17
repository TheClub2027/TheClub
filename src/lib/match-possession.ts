import type { LiveMatchAction } from "./game";

/** Estimate control time from the recorded action chain. Pass flight belongs
 * to the passing side until the next touch, including interceptions. */
export function getRecordedPossession(actions: readonly LiveMatchAction[], homeId: string, awayId: string, minutes: number, startingClubId: string, lastActionFraction = 1) {
  const weights = { home: 0, away: 0 };
  for (const [index, action] of actions.entries()) {
    if (action.clubId !== homeId && action.clubId !== awayId) continue;
    const distance = Math.hypot((action.targetX - action.x) * 1.05, (action.targetY - action.y) * 1.0625);
    const duration = action.type === "carry" ? 2 + distance / 4.5
      : action.type === "shot" ? 2 + distance / 22
        : ["corner", "free-kick", "throw-in", "goal-kick"].includes(action.type) ? 4 + distance / 16
          : action.type === "kickoff" ? 3 : 1.8 + distance / 15;
    weights[action.clubId === homeId ? "home" : "away"] += duration * (index === actions.length - 1 ? Math.max(0, Math.min(1, lastActionFraction)) : 1);
  }
  const total = weights.home + weights.away;
  const homeFraction = total ? weights.home / total : Number(startingClubId === homeId);
  const elapsed = Math.max(0, minutes);
  return { home: elapsed * homeFraction, away: elapsed * (1 - homeFraction) };
}
