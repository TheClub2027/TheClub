import type { Career, Player } from "./game";
import { isClubTrained, isTrainedAtClub } from "./season-planning";

/** The game uses a knockout cup calendar. Its opening fixture is the List A cutoff. */
export function continentalListDeadline(career: Career, clubId: string) {
  const cups = (career.continentalCompetitions ?? []).filter(c => c.season === career.season
    && c.continent === "Europe" && (!c.scope || c.scope === "continental")
    && c.entrants.some(e => e.clubId === clubId));
  const names = new Set(cups.map(c => c.name));
  const first = (career.continentalFixtures ?? []).filter(f => f.season === career.season
    && names.has(f.competitionName ?? "") && (f.homeClubId === clubId || f.awayClubId === clubId))
    .map(f => f.date).sort()[0];
  if (!first) return null;
  const day = new Date(`${first}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
}

export function isContinentalListLocked(career: Career, clubId: string, date = career.calendarDate ?? `${2025 + career.season}-07-01`) {
  const deadline = continentalListDeadline(career, clubId);
  if (!deadline || !date || date <= deadline) return false;
  const knockout = continentalKnockoutWindow(career, clubId);
  return !(knockout && date >= knockout.opens && date <= knockout.deadline);
}

/** The five-round game cup opens its final registration window before the quarter-finals. */
export function continentalKnockoutWindow(career: Career, clubId: string) {
  const cup = (career.continentalCompetitions ?? []).find(c => c.season === career.season
    && c.continent === "Europe" && (!c.scope || c.scope === "continental")
    && c.entrants.some(e => e.clubId === clubId));
  if (!cup) return null;
  const fixtures = (career.continentalFixtures ?? []).filter(f => f.season === career.season && f.competitionName === cup.name);
  const previous = fixtures.filter(f => f.competitionRound === 2);
  const next = fixtures.filter(f => f.competitionRound === 3);
  if (!previous.length || previous.some(f => !f.played) || !next.length
    || !next.some(f => f.homeClubId === clubId || f.awayClubId === clubId)) return null;
  const opens = new Date(`${previous.map(f => f.date).sort().at(-1)}T00:00:00Z`);
  opens.setUTCDate(opens.getUTCDate() + 1);
  const deadline = new Date(`${next.map(f => f.date).sort()[0]}T00:00:00Z`);
  deadline.setUTCDate(deadline.getUTCDate() - 1);
  return { opens: opens.toISOString().slice(0, 10), deadline: deadline.toISOString().slice(0, 10) };
}

/** A player fielded for another European club cannot switch during the league phase. */
export function continentalCupTiedIds(career: Career, clubId: string) {
  const window = continentalKnockoutWindow(career, clubId);
  const date = career.calendarDate ?? `${2025 + career.season}-07-01`;
  // A knockout registration can include players used by another club earlier.
  // After the deadline only the submitted list retains that clearance.
  if (window && date >= window.opens && date <= window.deadline) return new Set<string>();
  const saved = career.continentalListsByClub?.[clubId];
  const cleared = new Set(window && date > window.deadline && saved?.season === career.season && saved.knockoutBaseline
    ? saved.playerIds : []);
  const europeanNames = new Set((career.continentalCompetitions ?? []).filter(c => c.season === career.season
    && c.continent === "Europe" && (!c.scope || c.scope === "continental")).map(c => c.name));
  const tied = new Set<string>();
  for (const fixture of career.continentalFixtures ?? []) {
    if (fixture.season !== career.season || !fixture.played || !europeanNames.has(fixture.competitionName ?? "")) continue;
    if (fixture.homeClubId !== clubId) for (const id of fixture.homePlayerIds ?? []) tied.add(id);
    if (fixture.awayClubId !== clubId) for (const id of fixture.awayPlayerIds ?? []) tied.add(id);
  }
  return new Set([...tied].filter(id => !cleared.has(id)));
}

export type ContinentalMedicalReplacement = {
  originalId: string; replacementId: string; eligibleFrom: string; season: number; returned?: boolean;
};

/** The original player must be formally reinstated after the minimum period. */
export function returnContinentalMedicalPlayer(career: Career, originalId: string): Career {
  const clubId = career.clubId;
  const records = career.continentalMedicalReplacements?.[clubId] ?? [];
  const record = records.find(r => r.season === career.season && r.originalId === originalId && !r.returned);
  const player = career.players.find(p => p.id === originalId && p.clubId === clubId);
  const date = career.calendarDate ?? `${2025 + career.season}-07-01`;
  if (!record || !player || (player.injuryWeeksRemaining ?? 0) > 0 || date < record.eligibleFrom) return career;
  return { ...career, continentalMedicalReplacements: { ...career.continentalMedicalReplacements,
    [clubId]: records.map(r => r === record ? { ...r, returned: true } : r) } };
}

/** A documented long-term injury can release a temporary List A place. */
export function saveContinentalMedicalReplacement(career: Career, originalId: string, replacementId: string): Career {
  const clubId = career.clubId;
  const date = career.calendarDate ?? `${2025 + career.season}-07-01`;
  const window = continentalKnockoutWindow(career, clubId);
  if (!isContinentalListLocked(career, clubId, date) || window && date >= window.opens && date <= window.deadline) return career;
  const list = continentalRegistration(career, clubId);
  const original = career.players.find(p => p.id === originalId && p.clubId === clubId);
  const replacement = career.players.find(p => p.id === replacementId && p.clubId === clubId && !p.retired && p.age >= 16);
  const existing = career.continentalMedicalReplacements?.[clubId] ?? [];
  if (!original || !replacement || !list.listA.some(p => p.id === originalId) || list.eligibleIds.has(replacementId)
    || continentalCupTiedIds(career, clubId).has(replacementId) || !original.injury || !original.injuryStartDate
    || !original.injuryInitialWeeks || original.injuryStartDate > date || (original.injuryWeeksRemaining ?? 0) <= 0
    || (replacement.injuryWeeksRemaining ?? 0) > 0
    || (original.position === "GK") !== (replacement.position === "GK")
    || existing.some(r => r.season === career.season && (r.originalId === originalId || r.replacementId === replacementId))) return career;
  const minimumDays = original.position === "GK" ? 30 : 60;
  if (original.injuryInitialWeeks * 7 < minimumDays) return career;
  if (original.position !== "GK") {
    const club = career.clubs.find(c => c.id === clubId);
    if (!club) return career;
    const originalClubTrained = isTrainedAtClub(original, career);
    const replacementClubTrained = isTrainedAtClub(replacement, career);
    const countries = new Map(career.clubs.map(c => [c.id, c.country]));
    if (originalClubTrained && !replacementClubTrained) return career;
    if (!originalClubTrained && isClubTrained(original, career, club.country, countries)
      && !replacementClubTrained && !isClubTrained(replacement, career, club.country, countries)) return career;
    const cup = (career.continentalCompetitions ?? []).find(c => c.season === career.season && c.continent === "Europe" && (!c.scope || c.scope === "continental") && c.entrants.some(e => e.clubId === clubId));
    const round = (career.continentalFixtures ?? []).filter(f => f.competitionName === cup?.name && f.season === career.season && f.played && (f.homeClubId === clubId || f.awayClubId === clubId)).reduce((n,f) => Math.max(n, f.competitionRound ?? 0), 0);
    if (round > 2 || existing.some(r => r.season === career.season && career.players.find(p => p.id === r.originalId)?.position !== "GK")) return career;
  }
  const eligibleFrom = new Date(`${original.injuryStartDate}T00:00:00Z`);
  eligibleFrom.setUTCDate(eligibleFrom.getUTCDate() + minimumDays);
  const record = { originalId, replacementId, eligibleFrom: eligibleFrom.toISOString().slice(0, 10), season: career.season };
  return { ...career, continentalMedicalReplacements: { ...career.continentalMedicalReplacements, [clubId]: [...existing, record] } };
}

/** Suggested continental lists, using the recorded whole-season history.
 * UEFA Article 31 permits List B for qualifying young club-trained players.
 */
export function continentalRegistration(career: Career, clubId: string, roster = career.players) {
  const club = career.clubs.find(c => c.id === clubId);
  const cupTied = continentalCupTiedIds(career, clubId);
  const players = roster.filter(p => p.clubId === clubId && !p.retired && p.age >= 16 && !cupTied.has(p.id));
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
  // A confirmed list remains binding when a registered player leaves. Do not
  // silently replace departed players with an automatically generated list.
  const effective = saved?.season === career.season ? chosen.filter(id => validIds.has(id)) : suggested;
  const effectiveSet = new Set(effective);
  const replacements = (career.continentalMedicalReplacements?.[clubId] ?? []).filter(r => r.season === career.season);
  const blocked = new Set<string>();
  for (const record of replacements) {
    const replacement = candidates.find(p => p.id === record.replacementId);
    if (!effectiveSet.has(record.originalId) || !replacement) continue;
    if (record.returned) { blocked.add(record.replacementId); continue; }
    effectiveSet.delete(record.originalId);
    effectiveSet.add(record.replacementId);
    blocked.add(record.originalId);
  }
  return { listA: candidates.filter(p => effectiveSet.has(p.id)), listB: listB.filter(p => !blocked.has(p.id)), suggested, valid,
    eligibleIds: new Set([...effectiveSet, ...listB.filter(p => !blocked.has(p.id)).map(p => p.id)]) };
}

export function saveContinentalList(career: Career, ids: string[]): Career {
  if (isContinentalListLocked(career, career.clubId)) return career;
  const saved = career.continentalListsByClub?.[career.clubId];
  const window = continentalKnockoutWindow(career, career.clubId);
  const inKnockout = Boolean(window && career.calendarDate && career.calendarDate >= window.opens && career.calendarDate <= window.deadline);
  const current = saved?.season === career.season ? saved : undefined;
  const baseline = inKnockout ? (current?.knockoutBaseline ?? current?.playerIds ?? continentalRegistration(career, career.clubId).suggested) : undefined;
  if (baseline && ids.filter(id => !baseline.includes(id)).length > 3) return career;
  const next = { ...career, continentalListsByClub: { ...career.continentalListsByClub,
    [career.clubId]: { season: career.season, playerIds: ids, ...(baseline ? { knockoutBaseline: baseline } : {}) } } };
  return continentalRegistration(next, career.clubId).valid ? next : career;
}

/** Freeze the suggested list when the manager has not submitted one by the deadline. */
export function freezeContinentalLists(career: Career, date: string): Career {
  if (career.ownershipCareer || career.unemployed) return career;
  const clubId = career.clubId;
  const deadline = continentalListDeadline(career, clubId);
  if (!deadline || date <= deadline || career.continentalListsByClub?.[clubId]?.season === career.season) return career;
  const list = continentalRegistration(career, clubId);
  return { ...career, continentalListsByClub: { ...career.continentalListsByClub,
    [clubId]: { season: career.season, playerIds: list.suggested } } };
}

/** AI clubs submit their opening list when their first European fixture is played. */
export function freezeAIContinentalLists(career: Career, clubIds: string[], rosters: Map<string, Player[]>) {
  const lists = { ...career.continentalListsByClub };
  for (const clubId of clubIds) {
    if (clubId === career.clubId && !career.ownershipCareer && !career.unemployed) continue;
    if (!continentalListDeadline(career, clubId)) continue;
    const current = lists[clubId];
    if (current?.season === career.season) {
      const window = continentalKnockoutWindow(career, clubId);
      const date = career.calendarDate ?? "";
      const firstKnockout = window ? new Date(`${window.deadline}T00:00:00Z`) : null;
      if (firstKnockout) firstKnockout.setUTCDate(firstKnockout.getUTCDate() + 1);
      if (!window || !firstKnockout || date < window.opens || date > firstKnockout.toISOString().slice(0, 10) || current.knockoutBaseline) continue;
      // Submit once for the knockout round, keeping at most three new names.
      const planning = { ...career, calendarDate: window.opens, continentalListsByClub: lists };
      const roster = rosters.get(clubId) ?? [];
      const suggested = continentalRegistration(planning, clubId, roster).suggested;
      const byId = new Map(roster.map(p => [p.id, p]));
      let ids = [...current.playerIds];
      for (const id of suggested.filter(id => !ids.includes(id))) {
        if (ids.filter(existing => !current.playerIds.includes(existing)).length >= 3) break;
        const outgoing = ids.filter(existing => !suggested.includes(existing))
          .sort((a,b) => (byId.get(a)?.overall ?? 0) - (byId.get(b)?.overall ?? 0));
        for (const old of outgoing) {
          if ((byId.get(id)?.overall ?? 0) <= (byId.get(old)?.overall ?? 0)) continue;
          const proposed = ids.map(existing => existing === old ? id : existing);
          const trial = { ...planning, continentalListsByClub: { ...lists, [clubId]: { season: career.season, playerIds: proposed, knockoutBaseline: current.playerIds } } };
          if (continentalRegistration(trial, clubId, roster).valid) { ids = proposed; break; }
        }
      }
      lists[clubId] = { season: career.season, playerIds: ids, knockoutBaseline: current.playerIds };
      continue;
    }
    const list = continentalRegistration(career, clubId, rosters.get(clubId) ?? []);
    lists[clubId] = { season: career.season, playerIds: list.suggested };
  }
  return lists;
}
