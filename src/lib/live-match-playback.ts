import type { ActiveManagedMatch, MatchEvent, MatchStats } from "./game";
import { getLivePlaybackAction } from "./live-match-simulation";
import { getRecordedPossession } from "./match-possession";
import { getMatchRatingChanges } from "./match-ratings";

export type PlaybackStart = Pick<ActiveManagedMatch, "minute" | "homeGoals" | "awayGoals" | "stats" | "events" | "playerRatings">;

/** Reveal the recorded passage in the same order as the broadcast camera.
 * The saved match remains authoritative and is never mutated by this projection. */
export function projectLiveMatchPassage(match: ActiveManagedMatch, start: PlaybackStart | null, progress: number, homeId: string) {
  if (!start || progress >= 1) return { minute: match.minute, events: match.events, homeGoals: match.homeGoals, awayGoals: match.awayGoals, stats: match.stats };
  const fraction = Math.max(0, Math.min(1, progress));
  const actions = match.playSequence ?? [];
  const current = getLivePlaybackAction(actions, fraction);
  const indexes = new Map(actions.map((action, index) => [action.id, index]));
  const existing = new Set(start.events.map(event => event.id));
  const minute = start.minute + (match.minute - start.minute) * fraction;
  const visible = (event: MatchEvent) => {
    if (existing.has(event.id)) return true;
    if (event.type === "half-time" || event.type === "full-time") return false;
    const actionIndex = indexes.get(event.shotActionId ?? "") ?? indexes.get(event.sourceActionId ?? "") ?? indexes.get(event.id);
    if (actionIndex !== undefined) return actionIndex < current.index || (actionIndex === current.index && current.progress >= 0.8);
    return event.minute <= minute && fraction > 0;
  };
  const events = match.events.filter(visible);
  const goals = events.filter(event => event.type === "goal" && !existing.has(event.id));
  const homeGoals = start.homeGoals + goals.filter(event => event.clubId === homeId).length;
  const awayGoals = start.awayGoals + goals.filter(event => event.clubId !== homeId).length;
  const stats: MatchStats = { home: { ...start.stats.home }, away: { ...start.stats.away } };
  for (const side of ["home", "away"] as const) {
    const isHome = side === "home";
    const newEvents = events.filter(event => !existing.has(event.id) && (event.clubId === homeId) === isHome && event.clubId !== null);
    stats[side].shots += newEvents.filter(event => event.type === "shot").length;
    stats[side].shotsOnTarget += newEvents.filter(event => event.type === "shot" && (event.shotOutcome === "goal" || event.shotOutcome === "saved" || event.shotOutcome === "rebound")).length;
    stats[side].corners += newEvents.filter(event => event.type === "corner").length;
    const totalXg = Math.max(0, match.stats[side].expectedGoals - start.stats[side].expectedGoals);
    const shots = newEvents.filter(event => event.type === "shot");
    // Shot xG is recorded on the incident. For older saves without it,
    // distribute the passage total over the recorded shots.
    const recorded = shots.reduce((sum, event) => sum + (event.expectedGoals ?? 0), 0);
    const missing = shots.filter(event => event.expectedGoals === undefined).length;
    const sideShots = match.events.filter(event => !existing.has(event.id) && event.type === "shot" && event.clubId !== null && (event.clubId === homeId) === isHome);
    const known = sideShots.reduce((sum, event) => sum + (event.expectedGoals ?? 0), 0);
    const unknown = sideShots.filter(event => event.expectedGoals === undefined).length;
    stats[side].expectedGoals = start.stats[side].expectedGoals + Math.min(totalXg, recorded + (unknown ? Math.max(0, totalXg - known) * missing / unknown : 0));
  }
  const awayId = actions.find(action => action.clubId !== homeId)?.clubId ?? "__away";
  const visibleActions = actions.slice(0, Math.max(0, current.index + 1));
  const elapsed = Math.max(0, minute - start.minute);
  const control = getRecordedPossession(visibleActions, homeId, awayId, elapsed, actions[0]?.clubId ?? homeId, current.progress);
  stats.home.possession = Math.round((start.stats.home.possession * start.minute + control.home * 100) / Math.max(.001, minute));
  stats.away.possession = 100 - stats.home.possession;
  return { minute: Math.floor(minute), events, homeGoals, awayGoals, stats };
}

/** Ratings shown on the desk follow the same incident clock as the score. */
export function projectLivePlayerRatings<T extends { id: string; rating: number }>(
  players: readonly T[], start: PlaybackStart | null, progress: number, visibleEvents?: readonly MatchEvent[]
): T[] {
  if (!start || progress >= 1) return [...players];
  if (visibleEvents) {
    const previous = new Set(start.events.map(event => event.id));
    const incidents = visibleEvents.filter(event => !previous.has(event.id));
    const changes = getMatchRatingChanges(incidents);
    const dismissed = new Set(incidents.filter(event => event.type === "red-card").map(event => event.playerId));
    return players.map(player => ({ ...player, rating: dismissed.has(player.id) ? 4
      : Math.round(Math.max(4, Math.min(10, (start.playerRatings?.[player.id] ?? 6.2) + (changes.get(player.id) ?? 0))) * 10) / 10 }));
  }
  return players.map(player => {
    const initial = start.playerRatings?.[player.id] ?? 6.2;
    return { ...player, rating: Math.round((initial + (player.rating - initial) * progress) * 10) / 10 };
  });
}
