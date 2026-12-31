import type { Career, FootballStyle } from "./game";

export type CareerDecision = {
  id: string; clubId: string; managerId: string; date: string; season: number;
  kind: "Tactical plan" | "Recruitment" | "Development" | "Finance" | "Club direction";
  note: string; fixtureId?: string; formation: string; style: string;
};

export function recordCareerDecision(career: Career, input: Pick<CareerDecision, "kind" | "note" | "fixtureId">): Career {
  const note = input.note.trim().slice(0, 400);
  if (!note || career.unemployed || career.ownershipCareer) return career;
  const date = career.calendarDate ?? `${2025 + career.season}-07-01`;
  const previous = career.decisionJournal ?? [];
  let sequence = previous.length;
  while (previous.some(d => d.id === `${career.id}:decision:${sequence}`)) sequence++;
  const decision: CareerDecision = { ...input, note, id: `${career.id}:decision:${sequence}`, clubId: career.clubId,
    managerId: career.id, date, season: career.season, formation: career.formation, style: career.style as FootballStyle };
  return { ...career, decisionJournal: [...previous, decision].slice(-300) };
}

/** Results provide context for a decision; they do not establish causation. */
export function getCareerDecisionReviews(career: Career) {
  const fixtures = [...(career.matchArchive ?? []), ...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])];
  return (career.decisionJournal ?? []).filter(d => d.clubId === career.clubId && d.managerId === career.id).slice().reverse().map(decision => {
    const fixture = decision.fixtureId ? fixtures.find(f => f.id === decision.fixtureId && f.played) : undefined;
    const home = fixture?.homeClubId === decision.clubId;
    const score = fixture && fixture.homeGoals !== null && fixture.awayGoals !== null
      ? `${home ? fixture.homeGoals : fixture.awayGoals}–${home ? fixture.awayGoals : fixture.homeGoals}` : null;
    return { decision, fixture: fixture ?? null, score };
  });
}
