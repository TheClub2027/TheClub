import type { Career, Player } from "./game";
import { isClubTrained } from "./season-planning";
import { leagueDefinition } from "./league-pyramid";

/** EFL regulations 34.4 and 34.8–34.13, applied to league fixtures only. */
export function englishTeamSheetRules(career: Career, clubId: string) {
  const club = career.clubs.find(c => c.id === clubId);
  if (club?.country !== "England") return null;
  const tier = leagueDefinition(club.leagueId).tier;
  if (tier < 2 || tier > 4) return null;
  return { homegrownMinimum: 7, benchMaximum: tier === 2 ? 9 : 7, reducedBench: tier === 2 ? 8 : 6 };
}

/** Regulation 34.12. Transfer records represent the initial fee received.
 * The game records seasons rather than exact registration dates. */
export function englishDevelopedExemption(career: Career, clubId: string) {
  const club = career.clubs.find(c => c.id === clubId);
  if (!club || !englishTeamSheetRules(career, clubId)) return false;
  const tier = leagueDefinition(club.leagueId).tier;
  const qualifying = new Set<string>();
  for (const transfer of career.transferHistory ?? []) {
    if (transfer.fromClubId !== clubId || transfer.season > career.season
      || (transfer.upfrontFee ?? transfer.fee) < 10_000) continue;
    const player = career.players.find(p => p.id === transfer.playerId);
    const destination = career.clubs.find(c => c.id === player?.clubId);
    if (!player || !destination || destination.country !== "England") continue;
    // January age is derived from the stored birthday and current calendar.
    const birth = player.dateOfBirth ? new Date(player.dateOfBirth) : null;
    const calendar = career.calendarDate;
    const year = Number(calendar?.slice(0, 4)) + (Number(calendar?.slice(5, 7)) >= 7 ? 1 : 0);
    const januaryAge = birth && Number.isFinite(birth.getTime()) && Number.isFinite(year)
      ? year - birth.getUTCFullYear() - (birth.getUTCMonth() > 0 || birth.getUTCDate() > 1 ? 1 : 0)
      : player.age;
    if (januaryAge > 24) continue;
    const destinationTier = leagueDefinition(destination.leagueId).tier;
    const scholar = player.squadLevel === "U18" || player.squadLevel === "U16" || player.squadLevel === "Foundation";
    if (destinationTier > tier || scholar && destinationTier >= tier) continue;
    const seasons = new Set<number>();
    for (const record of player.academyHistory ?? []) if (record.clubId === clubId && record.age < 19) seasons.add(record.season);
    for (const record of player.clubHistory ?? []) {
      if (record.clubId !== clubId) continue;
      for (let s = record.fromSeason; s <= Math.min(record.toSeason ?? career.season, record.fromSeason + 30); s++) {
        if (player.age + s - career.season < 19) seasons.add(s);
      }
    }
    if (seasons.size >= 2) qualifying.add(player.id);
    if (qualifying.size >= 2) return true;
  }
  return false;
}

export function englishTeamSheetReport(career: Career, clubId: string, starters: Player[], bench: Player[]) {
  const rules = englishTeamSheetRules(career, clubId);
  if (!rules) return null;
  const countries = new Map(career.clubs.map(c => [c.id, c.country]));
  const homegrown = (p: Player) => isClubTrained(p, career, "England", countries);
  const developed = (p: Player) => {
    const seasons = new Set<number>();
    for (const record of p.academyHistory ?? []) if (record.clubId === clubId && record.age < 19) seasons.add(record.season);
    for (const record of p.clubHistory ?? []) {
      if (record.clubId !== clubId) continue;
      for (let year = record.fromSeason; year <= Math.min(record.toSeason ?? career.season, record.fromSeason + 30); year++) {
        const age = p.age + year - career.season;
        if (age < 19) seasons.add(year);
      }
    }
    // Whole-season records approximate the required twelve months.
    return seasons.size >= 2;
  };
  const sheet = [...new Map([...starters, ...bench].map(p => [p.id, p])).values()];
  const homegrownCount = sheet.filter(homegrown).length;
  const hasDeveloped = sheet.some(developed);
  const exempt = englishDevelopedExemption(career, clubId);
  const benchLimit = hasDeveloped || exempt ? rules.benchMaximum : rules.reducedBench;
  const errors = [];
  if (homegrownCount < rules.homegrownMinimum) errors.push(`Name at least ${rules.homegrownMinimum} homegrown players on the team sheet (${homegrownCount} selected).`);
  if (bench.length > benchLimit) errors.push(`The bench is limited to ${benchLimit} without a club-developed player.`);
  return { homegrownCount, hasDeveloped, exempt, benchLimit, errors, homegrown, developed };
}

/** Pick a legal bench where possible, preserving a goalkeeper and favouring quality. */
export function englishAutomaticBench(career: Career, clubId: string, starters: Player[], available: Player[]) {
  const report = englishTeamSheetReport(career, clubId, starters, []);
  if (!report) return available.slice(0, 7);
  const ranked = [...available].sort((a,b) => b.overall - a.overall || a.id.localeCompare(b.id));
  const bench: Player[] = [];
  const add = (p?: Player) => { if (p && !bench.some(x => x.id === p.id)) bench.push(p); };
  add(ranked.find(p => p.position === "GK"));
  if (!report.exempt && ![...starters, ...bench].some(report.developed)) add(ranked.find(report.developed));
  for (const p of ranked) {
    if ([...starters, ...bench].filter(report.homegrown).length >= 7) break;
    if (report.homegrown(p)) add(p);
  }
  const limit = report.exempt || [...starters, ...bench].some(report.developed) ? englishTeamSheetRules(career, clubId)!.benchMaximum : report.benchLimit;
  for (const p of ranked) { if (bench.length >= limit) break; add(p); }
  return bench.slice(0, limit);
}

/** Improve a proposed sheet through like-position changes before nominating substitutes. */
export function balanceEnglishTeamSheet(career: Career, clubId: string, starters: Player[], available: Player[]) {
  const eleven = [...starters];
  const pool = [...available];
  let bench = englishAutomaticBench(career, clubId, eleven, pool);
  let report = englishTeamSheetReport(career, clubId, eleven, bench);
  while (report && report.homegrownCount < 7) {
    const onSheet = new Set([...eleven, ...bench].map(p => p.id));
    const candidates = pool.filter(p => report!.homegrown(p) && !onSheet.has(p.id)).sort((a,b) => b.overall - a.overall);
    let changed = false;
    for (const incoming of candidates) {
      const index = eleven.findIndex(p => p.position === incoming.position && !report!.homegrown(p));
      if (index < 0) continue;
      const outgoing = eleven[index];
      const poolIndex = pool.findIndex(p => p.id === incoming.id);
      eleven[index] = incoming;
      pool.splice(poolIndex, 1, outgoing);
      bench = englishAutomaticBench(career, clubId, eleven, pool);
      const updated = englishTeamSheetReport(career, clubId, eleven, bench)!;
      if (updated.homegrownCount > report.homegrownCount) { report = updated; changed = true; break; }
      eleven[index] = outgoing;
      pool.splice(poolIndex, 1, incoming);
      bench = englishAutomaticBench(career, clubId, eleven, pool);
    }
    if (!changed) break;
  }
  return { starters: eleven, bench };
}
