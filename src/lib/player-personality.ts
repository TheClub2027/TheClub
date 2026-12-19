export type PersonalityTraits = {
  ambition: number; loyalty: number; professionalism: number; leadership: number; determination: number;
  temperament: number; adaptability: number; confidence: number; resilience: number; financialMotivation: number;
  competitiveness: number; discipline: number; teamwork: number; recognition: number; pressureHandling: number;
};

const clamp = (value: number) => Math.max(20, Math.min(99, Math.round(value)));
function hash(value: string) {
  let result = 2166136261;
  for (const character of value) result = Math.imul(result ^ character.charCodeAt(0), 16777619);
  return result >>> 0;
}

/** Stable individual traits, with the existing personality description retained as a bias. */
export function generatePersonalityTraits(id: string, personality = "Reserved", professionalism = 60, leadership = 55): PersonalityTraits {
  const trait = (name: string, base = 60) => clamp(base + hash(`${id}:${name}`) % 35 - 17);
  const ambitious = personality === "Ambitious", teamFirst = personality === "Team-first", fiery = personality === "Fiery";
  return { ambition: trait("ambition", ambitious ? 83 : 60), loyalty: trait("loyalty", teamFirst ? 81 : 60),
    professionalism: clamp(professionalism), leadership: clamp(leadership), determination: trait("determination", fiery ? 76 : 65),
    temperament: trait("temperament", fiery ? 43 : 66), adaptability: trait("adaptability"), confidence: trait("confidence", ambitious ? 74 : 62),
    resilience: trait("resilience", 64), financialMotivation: trait("financial", ambitious ? 70 : 58),
    competitiveness: trait("competitive", 68), discipline: trait("discipline", fiery ? 48 : 67), teamwork: trait("teamwork", teamFirst ? 85 : 62),
    recognition: trait("recognition", ambitious ? 82 : 58), pressureHandling: trait("pressure", 62) };
}

export function personalityTransferAdjustment(traits: PersonalityTraits, context: { sportingDifference: number; payRatio: number; sameClub: boolean }) {
  const sporting = Math.max(-12, Math.min(8, context.sportingDifference * (traits.ambition - 50) / 180));
  const financial = Math.max(-7, Math.min(7, (context.payRatio - 1) * (traits.financialMotivation - 45) / 3));
  return Math.round(sporting + financial + (context.sameClub ? Math.max(0, traits.loyalty - 50) * 0.12 : 0));
}

/** Training habits influence how consistently a player converts sessions into progress. */
export function personalityTrainingFactor(id: string, personality: string, traits?: PersonalityTraits) {
  const determination = traits?.determination ?? clamp((personality === "Fiery" ? 76 : 65) + hash(`${id}:determination`) % 35 - 17);
  const discipline = traits?.discipline ?? clamp((personality === "Fiery" ? 48 : 67) + hash(`${id}:discipline`) % 35 - 17);
  return 1 + (determination + discipline - 130) / 650;
}

export function relationshipAffinity(first: PersonalityTraits, second: PersonalityTraits, sharedCountry: boolean) {
  return Math.max(-30, Math.min(30, Math.round((first.teamwork + second.teamwork + first.temperament + second.temperament
    - first.competitiveness * 0.35 - second.competitiveness * 0.35 - 165) / 3 + (sharedCountry ? 5 : 0))));
}

export function peerMoraleInfluence(peerMorale: number, peerLeadership: number, relationshipStrength: number, type: "Friend" | "Mentor" | "Rival") {
  const influence = Math.max(-1, Math.min(1, (peerMorale - 60) / 35))
    * Math.max(0, Math.min(1, peerLeadership / 100)) * Math.max(0, Math.min(1, relationshipStrength / 100));
  return type === "Rival" ? -Math.abs(influence) * 0.45 : influence * (type === "Mentor" ? 1 : 0.75);
}
