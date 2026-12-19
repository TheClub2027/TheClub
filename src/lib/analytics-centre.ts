import type { Career, Fixture, Player, PlayerAttributeKey, PlayerAttributeMap } from "./game";
import { getAnalystSummary, getMatchTerritoryCells, getPressingAnalysis, getShapeAnalysis, getPassingNetwork, getPlayerContributions, getShotBreakdown } from "./match-analysis";

export const ANALYTICS_ATTRIBUTES: PlayerAttributeKey[] = ["pace", "shooting", "passing", "dribbling", "defending", "physical", "vision", "crossing", "finishing", "tackling", "strength", "stamina", "reactions", "handling", "positioning", "composure", "kicking", "jumping", "commandOfArea", "shotStopping", "reflexes", "communication"];
export type AnalyticsBrief = { id: string; title: string; position: Player["position"]; minimumAbility: number; minimumPotential: number; maxValue: number; notes: string };
export type TrainingEvidence = { date: string; playerId: string; clubId: string; focus: string; startOverall: number; endOverall: number; condition: number | null; changes: PlayerAttributeMap };

export function getTrainingTrend(career: Career, playerId?: string) {
  return (career.analyticsTrainingHistory ?? []).filter(e => e.clubId === career.clubId && (!playerId || e.playerId === playerId)).slice().sort((a,b) => a.date.localeCompare(b.date));
}

/** Only use recorded incidents. Missing event data is explicitly unavailable. */
export function analyseFixture(fixture: Fixture, clubId: string) {
  const events = fixture.events ?? [];
  const home = fixture.homeClubId === clubId;
  const opponentId = home ? fixture.awayClubId : fixture.homeClubId;
  const summary = getAnalystSummary(events, clubId, home);
  const opposition = getAnalystSummary(events, opponentId, !home);
  const actions = events.filter(event => ["pass", "carry", "shot"].includes(event.type));
  const evidence = actions.filter(event => event.clubId === clubId).length;
  return { fixture, home, opponentId, summary, opposition, evidence,
    confidence: evidence >= 100 ? "Higher" : evidence >= 30 ? "Moderate" : evidence > 0 ? "Low" : "Unavailable",
    territory: getMatchTerritoryCells(events, clubId, home),
    pressing: getPressingAnalysis(events, clubId, home), shape: getShapeAnalysis(events, clubId),
    passingNetwork: getPassingNetwork(events, clubId, home), contributions: getPlayerContributions(events, clubId),
    shots: getShotBreakdown(events, clubId) };
}

export function getAnalyticsFixtures(career: Career, clubId = career.clubId) {
  const byId = new Map<string, Fixture>();
  for (const fixture of [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? []), ...(career.matchArchive ?? [])]) {
    if (!fixture.played || (fixture.homeClubId !== clubId && fixture.awayClubId !== clubId)) continue;
    const previous = byId.get(fixture.id);
    // Archived summaries can omit event detail retained by the live fixture.
    if (!previous || (fixture.events?.length ?? 0) > (previous.events?.length ?? 0)) byId.set(fixture.id, fixture);
  }
  return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function compareOppositionReport(career: Career, fixture: Fixture) {
  const report = (career.oppositionScoutingReports ?? []).find(r => r.fixtureId === fixture.id && r.clubId === career.clubId && r.managerId === career.id);
  if (!report) return null;
  const home = fixture.homeClubId === report.opponentClubId;
  const actual = home ? fixture.homeTacticalSnapshot : fixture.awayTacticalSnapshot;
  const summary = getAnalystSummary(fixture.events ?? [], report.opponentClubId, home);
  return { report, actual: actual ?? null, formationMatched: actual ? actual.formation === report.opponentFormation : null,
    styleMatched: actual ? actual.style === report.opponentStyle : null, shots: summary.shots };
}

/** Annual changes are kept separate from temporary match ratings and current condition. */
export function getDevelopmentEvidence(player: Player) {
  const seasons = [...(player.seasonAttributeHistory ?? [])].sort((a, b) => b.season - a.season);
  const latest = seasons[0];
  const changes = latest ? ANALYTICS_ATTRIBUTES.flatMap(key => {
    const value = latest.changes[key] ?? ((latest.endAttributes[key] ?? 0) - (latest.startAttributes[key] ?? 0));
    return value ? [{ key, value }] : [];
  }).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)) : [];
  return { seasons, latest, changes, condition: player.condition ?? null, focus: player.trainingFocus, progress: player.overallProgress ?? null };
}

export function getSquadAnalytics(career: Career) {
  const players = career.players.filter(p => p.clubId === career.clubId && !p.retired && (!p.squadLevel || p.squadLevel === "First team"));
  const groups = (["GK", "DEF", "MID", "FWD"] as const).map(position => {
    const group = players.filter(p => p.position === position);
    return { position, count: group.length, average: group.length ? Math.round(group.reduce((n, p) => n + p.overall, 0) / group.length) : null };
  });
  const workload = [...players].sort((a, b) => (a.condition ?? 100) - (b.condition ?? 100));
  return { players, groups, workload, familiarity: career.clubs.find(c => c.id === career.clubId)?.tacticalFamiliarity ?? null };
}

export function updateAnalyticsBriefs(career: Career, briefs: AnalyticsBrief[]): Career {
  return { ...career, analyticsBriefs: briefs.slice(0, 12) };
}

/** Recruitment comparisons must use the manager's visible report, never hidden ability. */
export function rankBriefCandidates(career: Career, brief: AnalyticsBrief) {
  const reports = new Map((career.scoutingReports ?? []).filter(r => (r.managerId === career.id || r.clubId === career.clubId) && (!r.availableDate || r.availableDate <= (career.calendarDate ?? "9999-12-31"))).map(r => [r.playerId, r]));
  return career.players.flatMap(p => {
    if (p.retired || p.clubId === career.clubId || p.position !== brief.position) return [];
    const report = reports.get(p.id);
    if (!report || report.currentAbility < brief.minimumAbility || report.potential < brief.minimumPotential || report.marketValue > brief.maxValue) return [];
    return [{ player: p, ability: report.currentAbility, potential: report.potential, value: report.marketValue }];
  }).sort((a, b) => b.ability - a.ability || b.potential - a.potential || a.value - b.value).slice(0, 25);
}
