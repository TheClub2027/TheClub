import { getBoardPressureSignals, getCalendarDate, getClub, getManagerBriefing, getMatchPreparation, getTable, getTacticalChemistry, getClubFinancialForecast, type Career } from "./game";
import { analyseFixture, getAnalyticsFixtures } from "./analytics-centre";
import { generatePersonalityTraits } from "./player-personality";
import { supporterTrend } from "./supporter-history";
import { getClubDirection } from "./club-direction";

/** A read-only briefing assembled from the same evidence used by the simulation. */
export function getCareerIntelligence(career: Career) {
  const club = getClub(career);
  const squad = career.players.filter(p => p.clubId === club.id && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team"));
  const byId = new Map(squad.map(p => [p.id, p]));
  const selected = career.lineup.filter(id => byId.has(id));
  const chemistry = getTacticalChemistry(career, selected);
  const table = getTable(career);
  const row = table.find(r => r.clubId === club.id);
  const unique = getAnalyticsFixtures(career, club.id).filter(f => f.homeGoals !== null && f.awayGoals !== null);
  const matches = unique.slice(0, 8).map(f => {
    const home = f.homeClubId === club.id;
    const goalsFor = (home ? f.homeGoals : f.awayGoals)!;
    const goalsAgainst = (home ? f.awayGoals : f.homeGoals)!;
    return { fixture: f, opponent: getClub(career, home ? f.awayClubId : f.homeClubId).name, goalsFor, goalsAgainst,
      result: goalsFor > goalsAgainst ? "W" : goalsFor < goalsAgainst ? "L" : "D", analysis: analyseFixture(f, club.id) };
  });
  const pressure = getBoardPressureSignals(career);
  const relationships = squad.map(p => {
    const traits = p.personalityTraits ?? generatePersonalityTraits(p.id, p.personality, p.professionalism, p.leadership);
    return { player: p, traits, morale: p.morale, rapport: p.managerRapport ?? 58, condition: p.condition ?? null };
  }).sort((a, b) => a.rapport - b.rapport || a.morale - b.morale);
  const supporters = supporterTrend(club.supporterHistory ?? [], "Monthly");
  const forecast = getClubFinancialForecast(career, club.id, 1)[0];
  const direction = getClubDirection(career);
  const preparation = getMatchPreparation(career);
  const ideas = getManagerBriefing(career, 6);
  const trends = matches.filter(m => m.fixture.events?.length).map(m => ({ date: m.fixture.date, opponent: m.opponent,
    passes: m.analysis.summary.passAccuracy, territory: m.analysis.summary.finalThirdShare, xg: m.analysis.summary.expectedGoals,
    shots: m.analysis.summary.shots, confidence: m.analysis.confidence }));
  return { date: getCalendarDate(career), club, squad, selected, chemistry, row, position: table.findIndex(r => r.clubId === club.id) + 1,
    matches, trends, pressure, relationships, supporters, forecast, direction, preparation, ideas,
    promises: (career.managerPromises ?? []).filter(p => p.status === "Active"),
    welfare: (career.playerWelfareEvents ?? []).filter(e => e.clubId === club.id && e.status === "Pending") };
}

export function describeIntelligence(data: ReturnType<typeof getCareerIntelligence>) {
  const findings: { title: string; detail: string; route: "tactics" | "training" | "squad" | "finance" | "board" | "scouting" | "archive"; tone: "attention" | "positive" | "neutral" }[] = [];
  const recent = data.matches.slice(0, 5);
  if (recent.length) {
    const wins = recent.filter(m => m.result === "W").length;
    const scored = recent.reduce((n, m) => n + m.goalsFor, 0);
    const conceded = recent.reduce((n, m) => n + m.goalsAgainst, 0);
    findings.push({ title: "Recent Form", detail: `${wins} wins in ${recent.length} matches, ${scored} scored and ${conceded} conceded.`, route: "tactics", tone: wins === 0 ? "attention" : wins >= Math.ceil(recent.length * .6) ? "positive" : "neutral" });
  }
  if (data.trends.length) {
    const sample = data.trends.slice(0, 3);
    const xg = sample.reduce((n, m) => n + m.xg, 0) / sample.length;
    findings.push({ title: "Chance Creation", detail: `${xg.toFixed(2)} expected goals per match across ${sample.length} recorded games. Review the shot and territory evidence.`, route: "tactics", tone: "neutral" });
  }
  const tired = data.relationships.filter(p => p.condition !== null && p.condition < 75);
  if (tired.length) findings.push({ title: "Recovery Watch", detail: `${tired.length} senior players are below 75 condition. Review their workload before the next fixture.`, route: "training", tone: "attention" });
  const concerns = data.relationships.filter(p => p.rapport < 45 || p.morale < 50);
  if (concerns.length) findings.push({ title: "Dressing Room", detail: `${concerns.length} players have low morale or manager rapport. Start with ${concerns[0].player.name}.`, route: "squad", tone: "attention" });
  if (data.forecast) findings.push({ title: "Financial Outlook", detail: `Projected annual net ${data.forecast.net >= 0 ? "surplus" : "deficit"}. Review assumptions and commitments in Finances.`, route: "finance", tone: data.forecast.net < 0 ? "attention" : "neutral" });
  if (data.direction) findings.push({ title: "Club Identity", detail: `${data.direction.priorities[0].value} remains the club's stated football identity.`, route: "board", tone: "neutral" });
  return findings;
}
