import { tacticalPhasePlanForStyle, type Career, type FootballStyle, type TacticalPhasePlan } from "./game";
import { analyseFixture } from "./analytics-centre";
import { recordCareerDecision } from "./career-decisions";

export type TacticalRecommendation = { style: FootballStyle; phase: TacticalPhasePlan; pressing: number; line: number; tempo: number; width: number; rationale: string; confidence: "Low" | "Moderate"; sample: number };

/** Evidence-led suggestions remain editable and do not change match outcomes directly. */
export function recommendTactics(career: Career): TacticalRecommendation {
  const recent = [...new Map([...(career.matchArchive ?? []), ...career.fixtures].filter(f => f.played && (f.homeClubId === career.clubId || f.awayClubId === career.clubId) && f.events?.length).map(f => [f.id, f])).values()]
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0, 5);
  const summaries = recent.map(f => analyseFixture(f, career.clubId));
  const count = summaries.length;
  const ownXg = summaries.reduce((n,s) => n + s.summary.expectedGoals, 0) / Math.max(1,count);
  const conceded = summaries.reduce((n,s) => n + s.opposition.expectedGoals, 0) / Math.max(1,count);
  const accuracy = summaries.flatMap(s => s.summary.passAccuracy === null ? [] : [s.summary.passAccuracy]);
  const averageAccuracy = accuracy.reduce((a,b) => a+b,0) / Math.max(1, accuracy.length);
  const style: FootballStyle = count >= 2 && conceded > ownXg + .35 ? "Counter attack"
    : count >= 2 && accuracy.length >= 2 && averageAccuracy < 68 ? "High press" : "Possession";
  const settings = style === "Counter attack" ? [38,34,70,58] : style === "High press" ? [78,68,62,50] : [50,48,42,50];
  const rationale = count < 2 ? "Limited recorded match evidence. Patient build-up is a starting option; review it against the opposition."
    : style === "Counter attack" ? `Across ${count} matches, conceded xG averaged ${conceded.toFixed(2)} against ${ownXg.toFixed(2)} created. A deeper block may reduce exposure.`
    : style === "High press" ? `Pass accuracy averaged ${averageAccuracy.toFixed(0)}% across ${accuracy.length} matches with classified passes. A higher press is an alternative route to chances.`
    : `Across ${count} matches, the side created ${ownXg.toFixed(2)} xG per game. Patient build-up may help retain control.`;
  return { style, phase: tacticalPhasePlanForStyle(style), pressing: settings[0], line: settings[1], tempo: settings[2], width: settings[3], rationale, confidence: count >= 4 ? "Moderate" : "Low", sample: count };
}

export function applyEvidenceTactics(career: Career): Career {
  if (career.unemployed || career.ownershipCareer || career.activeMatch) return career;
  const r = recommendTactics(career);
  const next = { ...career, style: r.style, tacticalPhasePlan: r.phase, pressingIntensity: r.pressing,
    defensiveLine: r.line, passingTempo: r.tempo, attackingWidth: r.width, activeTacticalSystemId: null,
    tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - (career.style === r.style ? 2 : 5)) };
  const fixture = [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
    .filter(f => !f.played && (f.homeClubId === career.clubId || f.awayClubId === career.clubId))
    .sort((a,b) => a.date.localeCompare(b.date))[0];
  return recordCareerDecision(next, { kind: "Tactical plan", note: `Applied adviser recommendation: ${r.rationale}`, fixtureId: fixture?.id });
}
