/** Stable individual variation. The same player keeps their trajectory across saves. */
function developmentSeed(id: string, salt: string) {
  let hash = 2166136261;
  for (const char of id + ":" + salt) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

/** Intake assessments and eventual ceilings can diverge substantially. */
export function academyPotential(id: string, current: number, ordinaryHeadroom: number, investment = 0) {
  const outcome = developmentSeed(id, "ceiling");
  const exceptional = developmentSeed(id, "exceptional-ceiling");
  const normal = Math.max(current, Math.min(85, Math.round(current + ordinaryHeadroom + investment
    + (outcome < .20 ? -ordinaryHeadroom * .7 : outcome > .78 ? 7 : 0))));
  // Exceptional prospects are rare even in strong academies.
  if (exceptional < .00002) return Math.max(current, 96 + Math.floor(developmentSeed(id, "exceptional-rating") * 4));
  if (exceptional < .0001) return Math.max(current, 91 + Math.floor(developmentSeed(id, "exceptional-rating") * 5));
  if (exceptional < .0015) return Math.max(current, 86 + Math.floor(developmentSeed(id, "exceptional-rating") * 5));
  return normal;
}

export function youthGrowthResponse(id: string, age: number, appearances: number, injuryWeeks: number, professionalism: number) {
  if (age > 28) return 1;
  const response = .72 + developmentSeed(id, "training-response") * .58;
  const opportunity = age >= 16 ? .88 + Math.min(16, Math.max(0, appearances)) * .014 : 1;
  const health = 1 - Math.min(.38, Math.max(0, injuryWeeks) * .045);
  const habits = .94 + Math.max(0, Math.min(100, professionalism)) * .0012;
  return response * opportunity * health * habits;
}

export function youthMentoringResponse(mentorStrength: number, onLeave: boolean) {
  return (1 + Math.min(100, Math.max(0, mentorStrength)) * .0015) * (onLeave ? .78 : 1);
}

/** Clubs review older development players when their contracts expire. */
export function shouldReleaseDevelopmentPlayer(id: string, age: number, ability: number, potential: number, firstTeamAppearances: number, clubReputation: number, season: number) {
  if (age < 19 || age > 23) return false;
  const gap = Math.max(0, clubReputation * .78 - ability);
  const upside = Math.max(0, potential - ability);
  const risk = Math.max(0, Math.min(.85, .12 + (age - 19) * .12 + gap * .018 - upside * .012 - Math.min(10, firstTeamAppearances) * .045));
  return developmentSeed(id, "review-" + season) < risk;
}

export function shouldPromoteDevelopmentPlayer(id: string, age: number, ability: number, potential: number, seniorThreshold: number, squadSize: number, season: number) {
  if (age < 18 || squadSize >= 26 || ability < seniorThreshold - 5) return false;
  const chance = Math.max(.08, Math.min(.95, .35 + (ability - seniorThreshold) * .08 + (potential - ability) * .008));
  return developmentSeed(id, "promotion-" + season) < chance;
}

export function academyAgeGroup(age: number, senior = false) {
  if (senior) return "First team";
  if (age >= 21) return "Reserves";
  if (age >= 18) return "Under 21s";
  if (age < 6) return "Under 6s";
  if (age < 15) return `Under ${Math.floor(age) + 1}s`;
  if (age === 15) return "Under 16s";
  return "Under 18s";
}

/** Younger players are assessed on development, with no professional valuation. */
export function academyDevelopmentAssessment(id: string, age: number, ability: number) {
  const score = (salt: string) => Math.max(1, Math.min(100, Math.round(ability + (developmentSeed(id, salt) - .5) * 24)));
  return { phase: age < 12 ? "Foundation" : age < 16 ? "Youth development" : "Scholarship",
    ballSkills: score("ball-skills"), movement: score("movement"), decisions: score("decisions"), teamwork: score("teamwork") };
}

export function academyLegacyRecord(
  clubId: string,
  pathway: readonly { clubId?: string; age: number }[],
  spells: readonly { clubId: string | null; squadLevel: string; appearances: number; goals: number }[],
) {
  if (!pathway.some(record => record.clubId === clubId && record.age < 18)) return null;
  const senior = spells.filter(record => record.clubId === clubId && record.squadLevel === "First team");
  const appearances = senior.reduce((sum, record) => sum + record.appearances, 0);
  const goals = senior.reduce((sum, record) => sum + record.goals, 0);
  return appearances ? { appearances, goals, legend: appearances >= 150 || goals >= 75 } : null;
}
