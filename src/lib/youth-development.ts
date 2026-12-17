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
  const adjustment = outcome < .20 ? -ordinaryHeadroom * .7
    : outcome > .96 ? 22 + developmentSeed(id, "breakthrough") * 10
      : outcome > .78 ? 7 : 0;
  return Math.max(current, Math.min(99, Math.round(current + ordinaryHeadroom + investment + adjustment)));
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
