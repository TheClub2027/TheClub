import type { Career, Player } from "./game";
import { getCalendarDate, getNextFixture, getPlayerSuspensionMatches } from "./game";

/** Estimated return dates use the game's remaining whole-week injury duration.
 * Suspensions are competition-specific, so the count is shown without claiming
 * the player is necessarily banned for the next fixture. */
export function getMedicalInsights(career: Career) {
  const today = getCalendarDate(career);
  const nextFixture = getNextFixture(career);
  const players = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16);
  const senior = players.filter(p => !p.squadLevel || p.squadLevel === "First team");
  const returnDate = (p: Player) => {
    const weeks = p.injuryWeeksRemaining ?? 0;
    const time = Date.parse(today + "T12:00:00Z");
    return weeks > 0 && Number.isFinite(time) ? new Date(time + weeks * 7 * 86400000).toISOString().slice(0, 10) : null;
  };
  const injured = players.filter(p => (p.injuryWeeksRemaining ?? 0) > 0)
    .sort((a,b) => (b.injuryWeeksRemaining ?? 0) - (a.injuryWeeksRemaining ?? 0));
  const recovering = players.filter(p => !(p.injuryWeeksRemaining ?? 0) && p.condition != null && p.condition < 80)
    .sort((a,b) => a.condition! - b.condition!);
  const suspended = players.filter(p => (p.suspensionMatchesRemaining ?? 0) > 0)
    .sort((a,b) => (b.suspensionMatchesRemaining ?? 0) - (a.suspensionMatchesRemaining ?? 0));
  const selected = new Set([...career.lineup, ...(career.matchBench ?? [])]);
  const selectedInjured = injured.filter(p => selected.has(p.id));
  const fixtureAffected = nextFixture ? injured.filter(p => {
    const date = returnDate(p);
    return date !== null && date > nextFixture.date;
  }) : [];
  const fixtureSuspended = nextFixture ? suspended.filter(p => getPlayerSuspensionMatches(p, nextFixture.competition) > 0) : [];
  const selectedSuspended = fixtureSuspended.filter(p => selected.has(p.id));
  return { today, nextFixture, players, senior, injured, recovering, suspended, selectedInjured, fixtureSuspended, selectedSuspended,
    fixtureAffected, returnDate, history: players.filter(p => (p.careerInjuryWeeks ?? 0) > 0)
      .sort((a,b) => (b.careerInjuryWeeks ?? 0) - (a.careerInjuryWeeks ?? 0)) };
}
