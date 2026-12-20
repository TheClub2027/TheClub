import { getCalendarDate, getClub, getScoutingReport, type Career } from "./game";
import { getDevelopmentEvidence } from "./analytics-centre";
import { calculateSupporterAtmosphere } from "./supporter-atmosphere";

/** Development and recruitment signals use only the managed squad and available reports. */
export function getDevelopmentDesk(career: Career) {
  const club = getClub(career);
  const players = career.players.filter(p => p.clubId === club.id && !p.retired);
  return players.map(p => {
    const evidence = getDevelopmentEvidence(p);
    const headroom = Math.max(0, p.potential - p.overall);
    const readiness = p.age <= 21 && p.squadLevel !== "First team" && p.overall >= 55 && (p.condition ?? 100) >= 75;
    return { id: p.id, name: p.name, age: p.age, level: p.squadLevel ?? "First team", ability: p.overall,
      headroom, progress: evidence.progress, focus: p.trainingFocus, condition: p.condition ?? null,
      change: evidence.changes.slice(0, 3), recommendation: readiness ? "Review senior pathway" : (p.condition ?? 100) < 75 ? "Review recovery" : headroom >= 15 ? "Monitor development" : "Continue plan" };
  }).sort((a,b) => b.headroom - a.headroom || a.age - b.age);
}

export function getRecruitmentDesk(career: Career) {
  const reports = (career.scoutingReports ?? []).filter(r => (r.managerId === career.id || r.clubId === career.clubId) && (!r.availableDate || r.availableDate <= getCalendarDate(career)));
  const byId = new Map(reports.map(r => [r.playerId, r]));
  const wanted = new Set(career.successionTargetsByClub?.[career.clubId] ?? []);
  return [...new Set([...wanted, ...byId.keys()])].flatMap(id => {
    const player = career.players.find(p => p.id === id);
    if (!player || player.retired || player.clubId === career.clubId) return [];
    const report = byId.get(id);
    return [{ id, name: player.name, position: player.position, clubId: player.clubId, shortlisted: wanted.has(id),
      report: report ? getScoutingReport(career, id) ?? report : null }];
  });
}

export function getGroundOutlook(career: Career) {
  const club = getClub(career);
  const lastHome = [...(career.matchArchive ?? []), ...career.fixtures].filter(f => f.played && f.homeClubId === club.id && f.attendance != null)
    .sort((a,b) => b.date.localeCompare(a.date))[0];
  const capacity = club.stadium.capacity;
  const occupancy = lastHome && capacity > 0 ? Math.min(1, lastHome.attendance! / capacity) : null;
  const atmosphere = occupancy === null ? null : calculateSupporterAtmosphere({ occupancy, loyalty: club.supporterConfidence,
    confidence: club.supporterConfidence, standing: false, covered: club.stadium.roof !== "Open sky", awayShare: .1,
    rivalry: false, stakes: .5, recentForm: 0 });
  return { capacity, occupancy, atmosphere, date: lastHome?.date ?? null, stadiumName: club.stadium.name };
}
