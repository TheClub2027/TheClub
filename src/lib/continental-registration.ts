import type { Career, Player } from "./game";
import { isClubTrained, isTrainedAtClub } from "./season-planning";

/** Suggested continental lists, using the recorded whole-season history.
 * UEFA Article 31 permits List B for qualifying young club-trained players.
 */
export function continentalRegistration(career: Career, clubId: string) {
  const club = career.clubs.find(c => c.id === clubId);
  const players = career.players.filter(p => p.clubId === clubId && !p.retired && p.age >= 16);
  const loansByPlayer = new Map<string, NonNullable<Career["playerLoans"]>>();
  for (const loan of career.playerLoans ?? []) {
    if (loan.parentClubId !== clubId || loan.startSeason > career.season || loan.endSeason < career.season - 2) continue;
    loansByPlayer.set(loan.playerId, [...(loansByPlayer.get(loan.playerId) ?? []), loan]);
  }
  const clubCountries = new Map(career.clubs.map(c => [c.id, c.country]));
  const cutoff = `${2025 + career.season - 21}-01-01`;
  const yearsAtClub = (p: Player) => {
    const years = new Set((p.academyHistory ?? []).filter(r => r.clubId === clubId && r.age >= 15).map(r => r.season));
    for (const record of p.clubHistory ?? []) {
      if (record.clubId !== clubId) continue;
      for (let year = Math.max(record.fromSeason, career.season - 2); year <= Math.min(record.toSeason ?? career.season, career.season); year++) years.add(year);
    }
    if (p.age < 16 || !years.has(career.season)) return false;
    // Article 31.12 permits two uninterrupted years at the club, or three
    // consecutive years with at most one domestic loan lasting one season.
    const loans = loansByPlayer.get(p.id) ?? [];
    if (loans.some(loan => loan.startSeason <= career.season && loan.endSeason >= career.season
      && loan.status === "Active")) return false;
    if (years.has(career.season - 1) && !loans.some(loan => loan.startSeason <= career.season - 1
      && loan.endSeason >= career.season - 1)) return true;
    const recentLoans = loans.filter(loan => loan.endSeason >= career.season - 2 && loan.startSeason < career.season);
    const loanYears = new Set<number>();
    for (const loan of recentLoans) {
      if (!club?.country || clubCountries.get(loan.loanClubId) !== club.country || loan.endSeason !== loan.startSeason) return false;
      loanYears.add(loan.startSeason);
    }
    return p.age > 16 && recentLoans.length === 1 && loanYears.size === 1
      && [career.season - 2, career.season - 1].every(year => years.has(year) || loanYears.has(year));
  };
  const eligibleForB = players.filter(p => (p.dateOfBirth ? p.dateOfBirth >= cutoff : p.age < 21) && yearsAtClub(p));
  // A List B eligible keeper can instead occupy a List A place when needed
  // to satisfy the two-keeper minimum on List A.
  const eligibleBIds = new Set(eligibleForB.map(p => p.id));
  const seniorPlayers = players.filter(p => !p.squadLevel || p.squadLevel === "First team");
  const seniorKeepers = seniorPlayers.filter(p => p.position === "GK").sort((a, b) =>
    Number(eligibleBIds.has(a.id)) - Number(eligibleBIds.has(b.id)) || b.overall - a.overall);
  const forcedA = new Set(seniorKeepers.slice(0, 2).map(p => p.id));
  const listB = eligibleForB.filter(p => !forcedA.has(p.id));
  const bIds = new Set(listB.map(p => p.id));
  const candidates = seniorPlayers.filter(p => !bIds.has(p.id))
    .sort((a, b) => b.overall - a.overall || a.id.localeCompare(b.id));
  const countries = new Map(career.clubs.map(c => [c.id, c.country]));
  const clubTrained = new Set(candidates.filter(p => isTrainedAtClub({ ...p, clubId }, career)).map(p => p.id));
  const local = new Set(candidates.filter(p => clubTrained.has(p.id) || isClubTrained(p, career, club?.country ?? "", countries)).map(p => p.id));
  const listA: Player[] = [];
  const add = (p: Player) => { if (!listA.some(x => x.id === p.id)) listA.push(p); };
  const listLimit = (ids: string[]) => {
    const clubCount = ids.filter(id => clubTrained.has(id)).length;
    const associationCount = ids.filter(id => local.has(id) && !clubTrained.has(id)).length;
    return 17 + Math.min(8, clubCount + Math.min(4, associationCount));
  };
  candidates.filter(p => p.position === "GK").slice(0, 2).forEach(add);
  if (!listB.some(p => p.position === "GK")) candidates.filter(p => p.position === "GK").slice(0, 3).forEach(add);
  candidates.filter(p => clubTrained.has(p.id)).slice(0, 4).forEach(add);
  candidates.filter(p => local.has(p.id) && !clubTrained.has(p.id)).slice(0, 4).forEach(add);
  for (const p of candidates) {
    if (listA.some(x => x.id === p.id) || listA.length >= 25) continue;
    const proposed = [...listA.map(x => x.id), p.id];
    if (proposed.length > listLimit(proposed)) continue;
    add(p);
  }
  // A list with missing locally trained places has a reduced maximum.
  const maxA = listLimit(listA.map(p => p.id));
  if (listA.length > maxA) listA.splice(maxA);
  const suggested = listA.map(p => p.id);
  const saved = career.continentalListsByClub?.[clubId];
  const chosen = saved?.season === career.season ? saved.playerIds : suggested;
  const chosenSet = new Set(chosen);
  const validIds = new Set(candidates.map(p => p.id));
  const goalkeepersOnA = chosen.filter(id => candidates.find(p => p.id === id)?.position === "GK").length;
  const valid = chosen.length === chosenSet.size && chosen.every(id => validIds.has(id))
    && chosen.length <= listLimit(chosen)
    && goalkeepersOnA >= 2 && goalkeepersOnA + listB.filter(p => p.position === "GK").length >= 3;
  const effective = valid ? chosen : suggested;
  const effectiveSet = new Set(effective);
  return { listA: candidates.filter(p => effectiveSet.has(p.id)), listB, suggested, valid,
    eligibleIds: new Set([...effective, ...listB.map(p => p.id)]) };
}

export function saveContinentalList(career: Career, ids: string[]): Career {
  const next = { ...career, continentalListsByClub: { ...career.continentalListsByClub,
    [career.clubId]: { season: career.season, playerIds: ids } } };
  return continentalRegistration(next, career.clubId).valid ? next : career;
}
