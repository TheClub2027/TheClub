export type KnowledgeProfile = {
  id: string; nationality?: string; age?: number; overall?: number;
  clubReputation?: number; group?: string; squadLevel?: string; publicProfile?: boolean;
};

export function isPublicSeniorProfile(player: KnowledgeProfile) {
  const senior = player.age !== undefined && player.age >= 21
    && !["Academy", "Youth team", "Under 18", "Under 21"].includes(player.group ?? player.squadLevel ?? "");
  const clubReputation = player.clubReputation;
  return Boolean(player.publicProfile || (senior && (
    ((player.overall ?? 0) >= 85 && (clubReputation === undefined || clubReputation >= 65))
    || ((clubReputation ?? 0) >= 78 && (player.overall ?? 0) >= 75)
  )));
}

/** Public senior performances make established players widely known. */
export function initialPlayerKnowledge(country: string, player: KnowledgeProfile) {
  if (isPublicSeniorProfile(player)) return true;
  let firstHash = 2166136261, secondHash = 2246822519;
  for (const character of player.id) {
    firstHash = Math.imul(firstHash ^ character.charCodeAt(0), 16777619);
    secondHash = Math.imul(secondHash ^ character.charCodeAt(0), 32671953);
  }
  const youth = (player.age ?? 30) < 21 || player.group === "Academy" || player.squadLevel === "Academy";
  return (firstHash >>> 0) % 100 < (youth ? 7 : 20)
    || (player.nationality === country && (secondHash >>> 0) % 100 < (youth ? 18 : 45));
}

export function exactAgeRange(value: string) {
  if (!/^\d{1,2}$/.test(value)) return undefined;
  const age = Number(value);
  return age >= 5 && age <= 60 ? { minAge: age, maxAge: age } : undefined;
}
