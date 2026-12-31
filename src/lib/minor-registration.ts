const EU_EEA = new Set(["Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Iceland", "Ireland", "Italy", "Latvia", "Liechtenstein", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Norway", "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden"]);

/** Exceptional clearance must represent a documented, approved case. */
export type MinorClearance = { destinationCountry: string; destinationClubId?: string; sourceCountry?: string; basis: "EU/EEA pathway" | "Family relocation" | "Border" | "Humanitarian" | "Exchange"; approved: boolean; decisionDate?: string };

/** Facts supplied by the simulated world, independent of a manager's bid. */
export type MinorCircumstances = {
  familyRelocation?: { destinationCountry: string; nonFootballReasonVerified: boolean };
  border?: { sourceCountry: string; destinationCountry: string; homeToBorderKm: number; clubToBorderKm: number; homeToClubKm: number; remainsAtHome: boolean; associationsAgree: boolean; destinationClubId: string };
};

/** Stable fictional family circumstances; a bid cannot create a relocation. */
export function simulatedMinorCircumstances(playerId: string, sourceCountry?: string, borderContext?: {
  sourceCity?: string; destinationCountry: string; destinationCity: string; destinationClubId: string;
}): MinorCircumstances {
  if (!sourceCountry) return {};
  let seed = 2166136261;
  for (const char of playerId) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  const destinations = ["France", "Germany", "Spain", "Italy", "England", "Netherlands", "Belgium"].filter(c => c !== sourceCountry);
  if (seed % 40 === 0) return { familyRelocation: { destinationCountry: destinations[(seed >>> 8) % destinations.length], nonFootballReasonVerified: true } };
  // Fictional residences in cross-border football communities. Distances are
  // simulated for the player's home and ground, independently of the bid.
  const borders: [string, string, string, string][] = [
    ["France", "Lille", "Belgium", "Tournai"], ["France", "Strasbourg", "Germany", "Kehl"],
    ["Belgium", "Liège", "Netherlands", "Maastricht"], ["Germany", "Aachen", "Netherlands", "Maastricht"],
  ];
  if (borderContext && seed % 5 === 0 && borders.some(([a, ac, b, bc]) =>
    a === sourceCountry && ac === borderContext.sourceCity && b === borderContext.destinationCountry && bc === borderContext.destinationCity
    || b === sourceCountry && bc === borderContext.sourceCity && a === borderContext.destinationCountry && ac === borderContext.destinationCity)) {
    return { border: { sourceCountry, destinationCountry: borderContext.destinationCountry, destinationClubId: borderContext.destinationClubId,
      homeToBorderKm: 5 + (seed >>> 4) % 26, clubToBorderKm: 10 + (seed >>> 9) % 36,
      homeToClubKm: 35 + (seed >>> 14) % 50,
      remainsAtHome: true, associationsAgree: (seed >>> 20) % 5 !== 0 } };
  }
  return {};
}

export function documentedMinorBasis(input: { age: number; sourceCountry?: string; destinationCountry: string; destinationClubId: string; academyLevel: number; circumstances?: MinorCircumstances }): MinorClearance["basis"] | null {
  if (input.age >= 18 || !input.sourceCountry || input.sourceCountry === input.destinationCountry) return null;
  if (canRequestEuMinorClearance(input.age, input.sourceCountry, input.destinationCountry, input.academyLevel)) return "EU/EEA pathway";
  const family = input.circumstances?.familyRelocation;
  if (family?.destinationCountry === input.destinationCountry && family.nonFootballReasonVerified) return "Family relocation";
  const border = input.circumstances?.border;
  if (border && border.sourceCountry === input.sourceCountry && border.destinationCountry === input.destinationCountry && border.destinationClubId === input.destinationClubId
    && border.homeToBorderKm >= 0 && border.homeToBorderKm <= 50 && border.clubToBorderKm >= 0 && border.clubToBorderKm <= 50
    && border.homeToClubKm >= 0 && border.homeToClubKm <= 100 && border.remainsAtHome && border.associationsAgree) return "Border";
  return null;
}

export function minorTransferDecision(input: { age: number; sourceCountry?: string; destinationCountry: string; destinationClubId?: string; academyLevel: number; clearance?: MinorClearance }) {
  const { age, sourceCountry, destinationCountry, academyLevel, clearance } = input;
  if (age >= 18) return { allowed: true, reason: "Adult player." };
  if (!sourceCountry) return { allowed: false, reason: "The player's previous association must be verified before registering a minor." };
  if (sourceCountry === destinationCountry) return { allowed: true, reason: "Domestic move." };
  if (clearance?.approved && clearance.destinationCountry === destinationCountry
    && (clearance.basis === "EU/EEA pathway" || clearance.basis === "Family relocation" || clearance.basis === "Border")
    && (!clearance.destinationClubId || clearance.destinationClubId === input.destinationClubId)
    && (!clearance.sourceCountry || clearance.sourceCountry === sourceCountry)
    && (clearance.basis !== "EU/EEA pathway" || age >= 16 && EU_EEA.has(sourceCountry) && EU_EEA.has(destinationCountry) && academyLevel >= 2)) return { allowed: true, reason: `Approved minor exception: ${clearance.basis}.` };
  if (age >= 16 && EU_EEA.has(sourceCountry) && EU_EEA.has(destinationCountry)) {
    return academyLevel >= 2 ? { allowed: false, reason: "The EU/EEA youth pathway requires documented safeguarding approval before registration." }
      : { allowed: false, reason: "The club lacks the education and welfare provision required for an EU/EEA minor transfer." };
  }
  return { allowed: false, reason: "International transfers under 18 require an approved safeguarding exception." };
}

export function canRequestEuMinorClearance(age: number, sourceCountry: string | undefined, destinationCountry: string, academyLevel: number) {
  return age >= 16 && age < 18 && Boolean(sourceCountry && sourceCountry !== destinationCountry && EU_EEA.has(sourceCountry) && EU_EEA.has(destinationCountry)) && academyLevel >= 2;
}
