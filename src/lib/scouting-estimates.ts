export type ScoutingEstimate = {
  currentAbility: number;
  potential: number;
  marketValue: number;
  confidence: number;
  strengths: string[];
  weaknesses: string[];
  personalityObservation: string;
  tacticalSuitability: string;
  injuryConcerns: string;
  financialDemand: number;
  estimatedWeeklyWage?: number;
  developmentAdvice: string;
  attributeOffset: number;
  recommendation?: "Consider" | "Monitor" | "Pass";
  characterAssessment?: string;
  estimatedAttributes: Record<string, number>;
};

function noise(seed: string) {
  let value = 2166136261;
  for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return (value >>> 0) / 4294967295;
}

export function estimateScoutingReport(input: {
  playerId: string; clubId: string; scoutId?: string | null; assignment: number; ability: number; potential: number;
  wage?: number; value: number; scoutQuality: number; age: number; position: string;
  attributes?: Record<string, number>; personality?: string; injuryWeeks?: number; careerInjuryWeeks?: number; detail?: ScoutingDetail;
  character?: { professionalism: number; adaptability: number; consistency?: number };
}): ScoutingEstimate {
  const confidence = Math.min(97, Math.round(40 + input.scoutQuality * .38 + Math.min(4, input.assignment) * 7 + (input.detail === "Comprehensive" ? 8 : 0)));
  const seed = input.clubId + "|" + (input.scoutId ?? "club-scout") + "|" + input.playerId + "|" + input.assignment;
  const error = Math.max(2, Math.round((100 - confidence) / 6));
  const offset = (key: string, spread = error) => Math.round((noise(seed + "|" + key) * 2 - 1) * spread);
  const bound = (n: number) => Math.max(1, Math.min(99, Math.round(n)));
  const attributes = Object.entries(input.attributes ?? {}).filter(([, value]) => Number.isFinite(value))
    .map(([key, value]) => ({ key, value: bound(value + offset(key)) })).sort((a, b) => b.value - a.value);
  const roleKeys: Record<string, string[]> = {
    GK: ["handling", "reflexes", "commandOfArea"], DEF: ["tackling", "positioning", "strength"],
    MID: ["passing", "vision", "stamina"], FWD: ["finishing", "composure", "pace"],
  };
  const roleEvidence = (roleKeys[input.position] ?? []).flatMap(key => {
    const value = attributes.find(a => a.key === key);
    return value ? [value] : [];
  });
  const roleAverage = roleEvidence.length ? roleEvidence.reduce((n, a) => n + a.value, 0) / roleEvidence.length : null;
  const suitability = roleAverage === null ? "Further observation required for tactical suitability."
    : roleAverage >= 75 ? "Strong evidence for " + input.position + " duties, particularly " + roleEvidence.sort((a,b) => b.value-a.value)[0].key + "."
    : roleAverage >= 60 ? "Can cover " + input.position + " duties; review " + roleEvidence.sort((a,b) => a.value-b.value)[0].key + " against the tactical demands."
    : "May struggle with " + input.position + " duties. Review " + roleEvidence.sort((a,b) => a.value-b.value)[0].key + " before committing.";
  return {
    recommendation: roleAverage === null ? "Monitor" : roleAverage < 52 || (input.careerInjuryWeeks ?? 0) >= 30 ? "Pass" : roleAverage >= 72 && confidence >= 75 ? "Consider" : "Monitor",
    characterAssessment: input.character ? [
      "Professionalism " + bound(input.character.professionalism + offset("professionalism")),
      "Adaptability " + bound(input.character.adaptability + offset("adaptability")),
      input.character.consistency === undefined ? "Consistency unverified" : "Consistency " + bound(input.character.consistency + offset("consistency"))
    ].join(" · ") : "Character assessment requires further observation.",
    currentAbility: bound(input.ability + offset("ability")),
    potential: bound(Math.max(input.ability - 3, input.potential + offset("potential", error + (input.age < 21 ? 3 : 1)))),
    marketValue: Math.max(0, Math.round(input.value * (1 + (noise(seed + "|value") * 2 - 1) * (100 - confidence) / 180) / 1000) * 1000),
    confidence,
    strengths: attributes.slice(0, 3).map(item => item.key),
    weaknesses: attributes.slice(-3).reverse().map(item => item.key),
    personalityObservation: input.personality ? "Observed temperament: " + input.personality : "Further observation required",
    tacticalSuitability: suitability,
    injuryConcerns: [
      (input.injuryWeeks ?? 0) > 0 ? "Currently recovering from injury" : "No current injury observed",
      input.careerInjuryWeeks === undefined ? "History unverified" : input.careerInjuryWeeks >= 20 ? "Elevated injury risk" : input.careerInjuryWeeks >= 8 ? "Moderate injury risk" : "Low recorded injury burden",
      input.careerInjuryWeeks === undefined ? "" : input.careerInjuryWeeks + " career weeks missed",
    ].filter(Boolean).join(" · "),
    estimatedWeeklyWage: input.wage === undefined ? undefined : Math.max(0, Math.round(input.wage * (1 + offset("wage") / 70) / 100) * 100),
    financialDemand: Math.max(0, Math.round(input.value * .035 / 100) * 100),
    developmentAdvice: input.age < 23 ? "Prioritise suitable playing time and individual development." : "Maintain match fitness and review role suitability.",
    attributeOffset: error,
    estimatedAttributes: Object.fromEntries(attributes.map(item => [item.key, item.value])),
  };
}

export function estimateScoutingDuration(scoutQuality: number, previousReports = 0) {
  // A standard local assessment takes one week with a typical scout.
  // Repeat assessments take longer as the scout checks earlier observations.
  return Math.max(5, Math.min(14, 9 - Math.floor(scoutQuality / 25) + Math.min(3, previousReports)));
}

export type ScoutingDetail = "Standard" | "Comprehensive";
export function getScoutingSchedule(input: {
  quality: number; previousReports: number; regionalExpertise: number; travel: "Local" | "Domestic" | "International";
  matchAvailable: boolean; detail: ScoutingDetail;
}) {
  const base = estimateScoutingDuration(input.quality, input.previousReports);
  const travelDays = input.travel === "International" ? 3 : input.travel === "Domestic" ? 1 : 0;
  const familiarity = Math.min(2, Math.floor(input.regionalExpertise / 8) + (input.previousReports > 0 ? 1 : 0));
  const matchWait = input.matchAvailable ? 0 : 2;
  const detailDays = input.detail === "Comprehensive" ? 7 : 0;
  return { days: Math.max(5, base + travelDays + matchWait + detailDays - familiarity), travelDays, matchWait, detailDays, familiarity };
}
export function estimateScoutedAttribute(playerId: string, key: string, value: number, report: Pick<ScoutingEstimate, "attributeOffset" | "confidence" | "estimatedAttributes"> | undefined) {
  if (!report) return value;
  if (report.estimatedAttributes[key] !== undefined) return report.estimatedAttributes[key];
  const n = noise(playerId + "|" + key + "|" + report.confidence);
  return Math.max(1, Math.min(99, Math.round(value + (n * 2 - 1) * report.attributeOffset)));
}
export function rankScoutingLeads<T extends { id: string }>(candidates: T[], input: {
  assignmentId: string; ability: number; expertise: number; limit: number;
  priority?: "Balanced" | "Current ability" | "Development potential";
  observationDays?: number;
  evaluate: (candidate: T) => { ability: number; potential: number; age: number; geographicFit?: number } | null;
}) {
  const quality = Math.max(20, Math.min(100, input.ability + input.expertise + Math.min(20, Math.max(0, input.observationDays ?? 0) * .65)));
  return candidates.map(candidate => {
    const profile = input.evaluate(candidate);
    if (!profile) return null;
    const uncertainty = (100 - quality) / 2;
    const potentialWeight = input.priority === "Development potential" ? .75 : input.priority === "Current ability" ? .1 : profile.age < 23 ? .32 : .12;
    const observed = profile.ability * (1 - potentialWeight) + profile.potential * potentialWeight
      + (profile.geographicFit ?? 0) + (noise(input.assignmentId + "|" + candidate.id) * 2 - 1) * uncertainty;
    return { candidate, observed };
  }).filter((entry): entry is { candidate: T; observed: number } => Boolean(entry))
    .sort((a, b) => b.observed - a.observed || a.candidate.id.localeCompare(b.candidate.id))
    .slice(0, input.limit).map(entry => entry.candidate);
}
