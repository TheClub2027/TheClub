import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

type Sample = {
  sample: number; seed: number; leagueId: string; played: number;
  wins: number; draws: number; losses: number; points: number;
  promoted: boolean; relegated: boolean; dismissed: boolean;
  dismissalRound: number | null; actualEnglishFixtures: number;
  leagueDistributions?: Record<string, {
    matches: number; homeWins: number; draws: number; awayWins: number; homeGoals: number; awayGoals: number;
    byReputationGap: Record<string, { matches: number; favouriteWins: number; draws: number; underdogWins: number }>;
    byStyle: Record<string, { matches: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number }>;
  }>;
};
const checkpoint = JSON.parse(readFileSync(process.argv[2] ?? "reports/tc002-career-checkpoint.json", "utf8")) as {
  version: number; samples: Sample[]; failures: unknown[];
};
assert.equal(checkpoint.version, 1);
const samples = checkpoint.samples;
const summarize = (rows: Sample[]) => {
  const totals = rows.reduce((a, r) => {
    assert.equal(r.wins + r.draws + r.losses, r.played);
    assert.equal(r.wins * 3 + r.draws, r.points);
    assert.equal(r.dismissed, r.dismissalRound !== null);
    a.played += r.played; a.wins += r.wins; a.draws += r.draws; a.losses += r.losses;
    a.points += r.points; a.promoted += Number(r.promoted); a.relegated += Number(r.relegated);
    a.dismissed += Number(r.dismissed); a.fixtures += r.actualEnglishFixtures;
    return a;
  }, { played: 0, wins: 0, draws: 0, losses: 0, points: 0, promoted: 0, relegated: 0, dismissed: 0, fixtures: 0 });
  const rate = (n: number) => totals.played ? Math.round(n / totals.played * 10000) / 100 : null;
  return { careers: rows.length, ...totals, winDrawLossPercent: [rate(totals.wins), rate(totals.draws), rate(totals.losses)],
    pointsPerMatch: totals.played ? Math.round(totals.points / totals.played * 100) / 100 : null };
};
assert.equal(new Set(samples.map(r => r.sample)).size, samples.length);
const leagues = [...new Set(samples.map(r => r.leagueId))].sort();
const fixtureDistributions: Record<string, {
  matches: number; homeWins: number; draws: number; awayWins: number; homeGoals: number; awayGoals: number;
  byReputationGap: Record<string, { matches: number; favouriteWins: number; draws: number; underdogWins: number }>;
  byStyle: Record<string, { matches: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number }>;
}> = {};
for (const sample of samples) for (const [league, row] of Object.entries(sample.leagueDistributions ?? {})) {
  assert.equal(row.homeWins + row.draws + row.awayWins, row.matches);
  const target = fixtureDistributions[league] ??= { matches: 0, homeWins: 0, draws: 0, awayWins: 0, homeGoals: 0, awayGoals: 0, byStyle: {}, byReputationGap: {} };
  for (const key of ["matches", "homeWins", "draws", "awayWins", "homeGoals", "awayGoals"] as const) target[key] += row[key];
  for (const [style, stats] of Object.entries(row.byStyle)) {
    assert.equal(stats.wins + stats.draws + stats.losses, stats.matches);
    const styleTarget = target.byStyle[style] ??= { matches: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
    for (const key of ["matches", "wins", "draws", "losses", "goalsFor", "goalsAgainst"] as const) styleTarget[key] += stats[key];
  }
  for (const [band, stats] of Object.entries(row.byReputationGap ?? {})) {
    const bandTarget = target.byReputationGap[band] ??= { matches: 0, favouriteWins: 0, draws: 0, underdogWins: 0 };
    for (const key of ["matches", "favouriteWins", "draws", "underdogWins"] as const) bandTarget[key] += stats[key];
    if (band !== "Equal") assert.equal(stats.favouriteWins + stats.draws + stats.underdogWins, stats.matches);
  }
}
console.log(JSON.stringify({ complete: samples.length === 100, completed: samples.length, required: 100,
  recordedFailures: checkpoint.failures.length, overall: summarize(samples),
  samplesWithFixtureDistributions: samples.filter(r => r.leagueDistributions).length, fixtureDistributions,
  byLeague: Object.fromEntries(leagues.map(id => [id, summarize(samples.filter(r => r.leagueId === id))])),
  seeds: samples.map(r => r.seed).sort((a,b) => a-b),
  note: "Managed club season results include AI control after dismissal. These are descriptive samples, not independent match observations."
}, null, 2));
