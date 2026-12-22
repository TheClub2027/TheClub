import type { Career } from "./game";
import { getPlayerDetailedPositions } from "./game";
import { getWorldPlayerDetails } from "./world-database";
import { developmentOpinion } from "./development-opinion";
import { playerPerformanceHistory } from "./player-performance-history";

export function getRecruitmentComparison(career: Career, ids: string[]) {
  return [...new Set(ids)].slice(0, 4).flatMap(id => {
    const player = career.players.find(p => p.id === id) ?? getWorldPlayerDetails(id);
    if (!player) return [];
    const report = (career.scoutingReports ?? []).findLast(r => r.playerId === id &&
      (r.managerId === career.id || r.clubId === career.clubId) && (!r.availableDate || r.availableDate <= (career.calendarDate ?? "9999-12-31")));
    const own = player.clubId === career.clubId;
    const attributes = own ? player.attributes : report?.estimatedAttributes;
    const positions = getPlayerDetailedPositions(player);
    const squad = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.squadLevel === "First team" && p.position === player.position);
    const average = squad.length ? Math.round(squad.reduce((n,p) => n+p.overall,0)/squad.length) : null;
    const ability = own ? player.overall : report?.currentAbility ?? null;
    const strengths = attributes ? Object.entries(attributes).filter(([,v]) => typeof v === "number").sort((a,b) => b[1]! - a[1]!).slice(0, 3).map(([k]) => k) : [];
    const weaknesses = attributes ? Object.entries(attributes).filter(([,v]) => typeof v === "number").sort((a,b) => a[1]! - b[1]!).slice(0, 3).map(([k]) => k) : [];
    const history = own ? playerPerformanceHistory(career, id, "Last 5", "All", "All") : [];
    const role = player.position === "GK" ? ["handling","reflexes","positioning"] : player.position === "DEF" ? ["tackling","positioning","strength"] : player.position === "MID" ? ["passing","vision","stamina"] : ["finishing","composure","pace"];
    const roleValues = role.map(k => (attributes as Record<string, number | undefined> | undefined)?.[k]).filter((v): v is number => typeof v === "number");
    return [{ id, name: player.name, age: player.age, position: positions.map(p => p.position).join(" / "), ability,
      outlook: own ? "Own squad" : developmentOpinion(report?.potential, report?.confidence ?? 0),
      confidence: own ? 100 : report?.confidence ?? null, value: own ? player.value : report?.marketValue ?? null,
      wage: own ? player.wage : report?.estimatedWeeklyWage ?? null, strengths, weaknesses, attributes, history, role: role.join(" / "), roleFit: roleValues.length ? Math.round(roleValues.reduce((a,b)=>a+b,0)/roleValues.length) : null,
      squadDifference: ability !== null && average !== null ? ability-average : null,
      injury: own ? career.players.find(p => p.id === id)?.injuryWeeksRemaining ? "Currently injured" : "Available" : report?.injuryConcerns ?? "Unknown",
      stats: own || report ? player.seasonStats : undefined }];
  });
}
