import { competitionDisplayName } from "./competition-names";
import { competitionPaymentKey, cupPrize, leaguePrizeSchedule, type CompetitionPayment } from "./competition-rewards";
import type { WorldLeagueSeasonSummary, BackgroundCupTie } from "./world-season-simulation";
import { leagueDefinition } from "./league-pyramid";
import { WORLD_COUNTRIES } from "./world-leagues";

/** Validate a compact knockout ledger against the actual progressing field. */
export function validBackgroundCupTies(value: unknown, clubIds: ReadonlySet<string>, champion: string): value is BackgroundCupTie[] {
  if (!Array.isArray(value) || value.length !== clubIds.size - 1 || clubIds.size < 2) return false;
  const eliminated = new Set<string>();
  const rounds = new Map<number, Set<string>>();
  const winners = new Map<number, Set<string>>();
  for (const tie of value) {
    if (!Array.isArray(tie) || (tie.length !== 6 && tie.length !== 8)) return false;
    const [round, home, away, hg, ag, winner, hp, ap] = tie;
    if (!Number.isInteger(round) || round < 1 || round > 20 || !clubIds.has(home) || !clubIds.has(away) || home === away ||
      ![hg,ag].every(n => Number.isInteger(n) && n >= 0 && n <= 20) || (winner !== home && winner !== away)) return false;
    if (hg === ag ? tie.length !== 8 || ![hp,ap].every(n => Number.isInteger(n) && n >= 0 && n <= 20) || hp === ap ||
      winner !== (hp > ap ? home : away) : tie.length !== 6 || winner !== (hg > ag ? home : away)) return false;
    const participants = rounds.get(round) ?? new Set<string>();
    if (participants.has(home) || participants.has(away) || eliminated.has(home) || eliminated.has(away)) return false;
    participants.add(home); participants.add(away); rounds.set(round, participants);
    const victors = winners.get(round) ?? new Set<string>(); victors.add(winner); winners.set(round, victors);
    eliminated.add(winner === home ? away : home);
  }
  const last = Math.max(...rounds.keys());
  if (last !== Math.ceil(Math.log2(clubIds.size)) || rounds.size !== last || winners.get(last)?.size !== 1 || !winners.get(last)?.has(champion)) return false;
  const first = rounds.get(1);
  if (!first || first.size !== 2 * (clubIds.size - 2 ** (last - 1))) return false;
  for (let round = 2; round <= last; round++) {
    const ids = rounds.get(round), previous = winners.get(round - 1);
    if (!ids || !previous || [...previous].some(id => !ids.has(id))) return false;
    for (const id of ids) {
      const earlier = [...rounds].some(([r, seen]) => r < round && seen.has(id));
      if (earlier ? !previous.has(id) : round !== 2) return false;
    }
  }
  return true;
}

/** Recover a final only from a verified league-cup bracket. */
export function validatedBackgroundLeagueCup(ties: unknown, clubIds: ReadonlySet<string>, country: string) {
  if (!Array.isArray(ties) || !ties.length) return undefined;
  const entrants = new Set<string>();
  for (const tie of ties) if (Array.isArray(tie)) { entrants.add(tie[1]); entrants.add(tie[2]); }
  if (entrants.size < 2 || entrants.size > clubIds.size || [...entrants].some(id => !clubIds.has(id))) return undefined;
  const last = [...ties].sort((a,b) => b[0]-a[0])[0];
  if (!validBackgroundCupTies(ties, entrants, last[5])) return undefined;
  const [round,home,away,homeGoals,awayGoals,championClubId,homePenalties,awayPenalties] = last;
  return { competition: "The Club " + country + " League Shield", championClubId, runnerUpClubId: championClubId === home ? away : home,
    homeClubId: home, awayClubId: away, homeGoals, awayGoals,
    ...(homePenalties === undefined ? {} : {homePenalties, awayPenalties}) };
}

/** Reconstruct the same dated-season prize obligations from compact world archives. */
export function backgroundCompetitionPayments(summary: WorldLeagueSeasonSummary, clubIdFilter?: string): CompetitionPayment[] {
  const payments: CompetitionPayment[] = [];
  const country = WORLD_COUNTRIES[summary.countryIndex]?.country;
  const add = (competition: string, clubId: string, reason: string, amount: number) => {
    if (clubIdFilter && clubId !== clubIdFilter) return;
    payments.push({ id: competitionPaymentKey(summary.season, competition, clubId, reason), season: summary.season, competition, clubId, reason, amount });
  };
  for (const table of summary.tables ?? []) {
    const league = leagueDefinition(table.leagueId);
    const prizes = leaguePrizeSchedule(league.tier, table.rows.length, league.country);
    table.rows.forEach(([id], index) => add(competitionDisplayName(league.name), id, "Position " + (index+1), prizes[index]));
  }
  const ties = summary.nationalCupTies ?? [];
  if (summary.nationalCup && ties.length) {
    const total = Math.max(...ties.map(t => t[0]));
    const name = competitionDisplayName(summary.nationalCup.competition);
    for (const [round,home,away,,,winner] of ties) {
      const loser = winner === home ? away : home;
      add(name,winner,"Round " + round + " win",cupPrize(1,round,total,true,round === total,name,country));
      add(name,loser,"Round " + round + " participation",cupPrize(1,round,total,false,round === total,name,country));
    }
  }
  if (summary.leagueCup && summary.leagueCupTies?.length) {
    const total = Math.max(...summary.leagueCupTies.map(t => t[0]));
    const name = competitionDisplayName(summary.leagueCup.competition);
    for (const [round,home,away,,,winner] of summary.leagueCupTies) {
      add(name,winner,"Round " + round + " win",cupPrize(2,round,total,true,round === total,name,country));
      add(name,winner === home ? away : home,"Round " + round + " participation",cupPrize(2,round,total,false,round === total,name,country));
    }
  }
  return payments;
}
