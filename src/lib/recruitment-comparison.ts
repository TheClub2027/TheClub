import { latestScoutingReports } from "./scouting-target-ranking";
import type { Career } from "./game";
import { getPlayerDetailedPositions, getClub } from "./game";
import { getWorldPlayerDetails } from "./world-database";
import { scoutingReportAge } from "./scouting-report-age";
import { developmentOpinion } from "./development-opinion";
import { playerPerformanceHistory } from "./player-performance-history";

export function getRecruitmentComparison(career: Career, ids: string[]) {
  return [...new Set(ids)].slice(0, 4).flatMap(id => {
    const player = career.players.find(p => p.id === id) ?? getWorldPlayerDetails(id);
    if (!player) return [];
    const report = latestScoutingReports((career.scoutingReports ?? []).filter(r => r.playerId === id && (r.managerId === career.id || r.clubId === career.clubId)), career.calendarDate ?? "2026-07-01")[0];
    const own = player.clubId === career.clubId;
    const age = own ? null : scoutingReportAge(report?.availableDate, career.calendarDate ?? "2026-07-01");
    const error = report ? Math.max(2, Math.round((100 - (report.confidence ?? 50)) / 6)) + (age?.days == null ? 4 : Math.min(8, Math.floor(age.days / 90))) : null;
    const attributes = own ? player.attributes : report?.estimatedAttributes;
    const positions = getPlayerDetailedPositions(player);
    const squad = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.squadLevel === "First team" && p.position === player.position);
    const average = squad.length ? Math.round(squad.reduce((n,p) => n+p.overall,0)/squad.length) : null;
    const ability = own ? player.overall : report?.currentAbility ?? null;
    const strengths = attributes ? Object.entries(attributes).filter(([,v]) => typeof v === "number").sort((a,b) => b[1]! - a[1]!).slice(0, 3).map(([k]) => k) : [];
    const weaknesses = attributes ? Object.entries(attributes).filter(([,v]) => typeof v === "number").sort((a,b) => a[1]! - b[1]!).slice(0, 3).map(([k]) => k) : [];
    const history = own || report ? playerPerformanceHistory(career, id, "Last 5", "All", "All") : [];
    const recorded = history.filter(r => r.minutes !== null && r.minutes >= 30);
    const comparable = recorded.filter(r => r.opponentReputation !== null);
    const oppositionAverage = comparable.length ? Math.round(comparable.reduce((n,r) => n + (r.opponentReputation ?? 0),0) / comparable.length) : null;
    const injuryMatches = own || report ? [...career.fixtures, ...(career.matchArchive ?? [])].filter(f => f.played && f.events?.some(e => e.type === "injury" && e.playerId === id)) : [];
    const ageing = squad.filter(p => p.age >= 30).sort((a,b) => b.overall-a.overall)[0];
    const tacticalStyle = getClub(career).dna?.tacticalIdentity;
    const roleName = player.role ?? (player.position === "GK" ? "Goalkeeper" : player.position === "DEF" ? "Centre-back" : player.position === "MID" ? "Midfielder" : "Forward");
    const role = /sweeper keeper/i.test(roleName) ? ["kicking","reflexes","positioning","reactions"] : player.position === "GK" ? ["handling","reflexes","positioning"]
      : /ball-playing/i.test(roleName) ? ["passing","vision","tackling"] : /wing-back|full-back/i.test(roleName) ? ["crossing","pace","tackling","stamina"]
      : /playmaker/i.test(roleName) ? ["passing","vision","composure"] : /pressing/i.test(roleName) ? ["stamina","workRate","tackling"]
      : /inside forward/i.test(roleName) ? ["dribbling","finishing","pace"] : player.position === "DEF" ? ["tackling","positioning","strength"]
      : player.position === "MID" ? ["passing","vision","stamina"] : ["finishing","composure","pace"];
    const roleValues = role.map(k => (attributes as Record<string, number | undefined> | undefined)?.[k]).filter((v): v is number => typeof v === "number");
    return [{ id, name: player.name, age: player.age, position: positions.map(p => p.position).join(" / "), ability,
      outlook: own ? "Own squad" : developmentOpinion(report?.potential, report?.confidence ?? 0),
      reportAge: own ? "Own squad" : age?.label ?? "No report",
      abilityRange: ability === null ? "Unknown" : own ? String(ability) : error === null ? "Unknown" : (Math.max(1, ability - error) + "–" + Math.min(99, ability + error)),
      confidence: own ? 100 : report?.confidence ?? null, value: own ? player.value : report?.marketValue ?? null,
      wage: own ? player.wage : report?.estimatedWeeklyWage ?? null, strengths, weaknesses, attributes, history, role: roleName + " · " + role.join(" / "), roleFit: roleValues.length ? Math.round(roleValues.reduce((a,b)=>a+b,0)/roleValues.length) : null,
      fitAdvice: roleValues.length ? (Math.min(...roleValues) < 55 ? "A key role attribute needs development."
        : average !== null && ability !== null && ability > average ? "Could improve the current positional group; assess adaptation."
        : "Attributes support this role; compare with existing options and match evidence.") : "Scout to assess role suitability.",
      oppositionAverage, sample: recorded.length, goalsPer90: recorded.length ? (recorded.reduce((n,r) => n + (r.goals ?? 0),0) * 90 / recorded.reduce((n,r) => n + (r.minutes ?? 0),0)).toFixed(2) : null,
      injuryMatches: own || report ? new Set(injuryMatches.map(f => f.id)).size : null,
      succession: ageing ? "Potential cover for " + ageing.name + " (age " + ageing.age + ")" : "No ageing positional leader identified",
      tacticalStyle: tacticalStyle ?? "Unspecified",
      squadDifference: ability !== null && average !== null ? ability-average : null,
      injury: own ? career.players.find(p => p.id === id)?.injuryWeeksRemaining ? "Currently injured" : "Available" : report?.injuryConcerns ?? "Unknown",
      stats: own || report ? player.seasonStats : undefined }];
  });
}

/** Rank assessed candidates against actual first-team positional depth. */
export function squadWeaknessRecommendations(career: Career, ids: string[]) {
  const squad = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.squadLevel === "First team");
  return [...new Set(ids)].flatMap(id => {
    const player = career.players.find(p => p.id === id) ?? getWorldPlayerDetails(id);
    const report = latestScoutingReports((career.scoutingReports ?? []).filter(r => r.playerId === id && (r.managerId === career.id || r.clubId === career.clubId)), career.calendarDate ?? "2026-07-01")[0];
    if (!player || !report || player.clubId === career.clubId) return [];
    const group = squad.filter(p => p.position === player.position);
    const average = group.length ? group.reduce((n,p) => n + p.overall, 0) / group.length : 0;
    const improvement = Math.round(report.currentAbility - average);
    return [{ id, name: player.name, position: player.position, improvement, depth: group.length,
      reason: group.length < 3 ? "Thin positional depth" : "Potential improvement on group average" }];
  }).filter(p => p.depth < 3 || p.improvement > 0)
    .sort((a,b) => a.depth - b.depth || b.improvement - a.improvement).slice(0, 8);
}
