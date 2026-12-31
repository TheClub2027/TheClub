import { mediaHash } from "./media-personalities";
export type ManagerEvidence = { matches: number; wins: number; draws: number; titles: number; promotions: number; youthDebuts: number; transferProfit: number; qualifications: number; reputation: number; operating?: { income: number; expenditure: number; wages: number; statements: number } };
export type ChairmanPriorities = { youth: number; results: number; finances: number; identity: number; licence: number; reputation: number };
export function chairmanPriorities(clubId: string): ChairmanPriorities {
  const seed = mediaHash(clubId);
  return { youth: 10 + seed % 25, results: 25 + (seed >>> 5) % 25, finances: 10 + (seed >>> 10) % 25,
    identity: 10 + (seed >>> 15) % 25, licence: 1, reputation: 15 + (seed >>> 20) % 20 };
}
export function assessChairmanFit(input: ManagerEvidence, priorities: ChairmanPriorities, clubReputation: number, tierJump: number, identityMatch: boolean) {
  const rate = (input.wins * 3 + input.draws + 6) / (3 * (input.matches + 5));
  const operating = input.operating;
  // Limit the influence of short records and avoid rewarding raw club wealth.
  const margin = operating && operating.income > 0 ? (operating.income - operating.expenditure) / operating.income : null;
  const operatingAdjustment = margin === null ? 0 : Math.max(-15, Math.min(15, margin * 30)) * Math.min(1, operating!.statements / 10);
  const evidence = [
    { label: "Results", value: Math.min(100, rate * 100 + input.titles * 4 + input.promotions * 3), weight: priorities.results },
    { label: "Youth Development", value: Math.min(100, 40 + input.youthDebuts * 6), weight: priorities.youth },
    { label: "Financial Record", value: Math.max(10, Math.min(100, 55 + input.transferProfit / 1e6 * 2 + operatingAdjustment)), weight: priorities.finances },
    { label: "Tactical Identity", value: identityMatch ? 85 : 48, weight: priorities.identity },
    { label: "Reputation", value: Math.max(0, Math.min(100, 60 + (input.reputation - clubReputation) * 1.5)), weight: priorities.reputation },
  ];
  const weighted = evidence.reduce((n, e) => n + e.value * e.weight, 0) / evidence.reduce((n, e) => n + e.weight, 0);
  const experienceGate = tierJump >= 2 && (input.matches < 100 || input.promotions + input.titles < 2);
  const licenceGate = clubReputation >= 80 && input.qualifications < 1;
  const score = Math.round(Math.max(0, Math.min(experienceGate ? 35 : licenceGate ? 49 : 95, weighted - Math.max(0, tierJump) * 5)));
  return { score, experienceGate, licenceGate, evidence };
}

export function managerAdvert(club: { id: string; reputation: number; targetPosition: number; balance?: number; transferBudget?: number; wageBudget?: number }, date: string) {
  const priorities = chairmanPriorities(club.id);
  const seed = mediaHash(club.id + date.slice(0, 7));
  const deadline = new Date(Date.parse(date.slice(0, 7) + "-01T12:00:00Z") + (20 + seed % 9) * 86400000).toISOString().slice(0, 10);
  const wage = Math.round((600 + club.reputation ** 2 * 1.1) / 100) * 100;
  return { deadline, salary: [Math.round(wage * .8 / 100) * 100, Math.round(wage * 1.2 / 100) * 100],
    essential: club.reputation >= 80 ? "Senior coaching qualification and comparable experience" : "A credible coaching and results record",
    desirable: priorities.youth > priorities.results ? "Academy development" : priorities.finances > 25 ? "Financial management" : "Tactical adaptability",
    philosophy: ["Youth development", "Results and promotion", "Financial sustainability", "Tactical identity"]
      .map((label, i) => ({ label, weight: [priorities.youth, priorities.results, priorities.finances, priorities.identity][i] }))
      .sort((a,b) => b.weight - a.weight).slice(0, 2).map(p => p.label),
    budget: club.transferBudget ?? null, balance: club.balance ?? null, target: club.targetPosition };
}

/** A board's competing shortlist is fixed for the vacancy and review period. */
export function assessApplicantCompetition(clubId: string, period: string, reputation: number) {
  const seed = mediaHash(clubId + ":shortlist:" + period);
  const count = 1 + seed % 4;
  const scores = Array.from({ length: count }, (_, index) =>
    Math.max(42, Math.min(88, 48 + reputation * .24 + mediaHash(clubId + ":" + period + ":" + index) % 19)));
  const strongest = Math.round(Math.max(...scores));
  return { count, strongest, shortlistThreshold: Math.max(52, strongest - 8) };
}

/** Compare the final interview with the board's recorded competing field. */
export function assessFinalManagerCompetition(application: number, interview: number,
  competition?: ReturnType<typeof assessApplicantCompetition>) {
  const score = Math.round(interview * .65 + application * .35);
  const required = Math.max(61, competition ? competition.strongest - 5 : 61);
  return { score, required, successful: interview >= 66 && score >= required };
}

/** Set an initial offer and the board's negotiating limits for this appointment. */
export function managerContractTerms(input: { clubReputation: number; managerReputation: number; assessment: number;
  currentContract?: { weeklyWage: number; endSeason: number } | null; season: number }) {
  const baseWage = Math.max(250, Math.round((500 + input.clubReputation ** 2 * 8 + input.managerReputation * 25) / 250) * 250);
  const maxYears = input.assessment >= 75 && input.managerReputation >= input.clubReputation - 5 ? 3 : 2;
  const remaining = input.currentContract ? Math.max(1, input.currentContract.endSeason - input.season + 1) : 0;
  const compensation = input.currentContract ? Math.round(Math.max(0, input.currentContract.weeklyWage) * Math.min(52, remaining * 13)) : 0;
  return { baseWage, maxYears, years: 2, compensation };
}

/** Longer commitments trade salary flexibility for security. A failed proposal leaves the offer intact. */
export function assessManagerTerms(terms: ReturnType<typeof managerContractTerms>, wage: number, years: number, attempts: number) {
  if (!Number.isFinite(wage) || wage < 250 || !Number.isInteger(years) || years < 1 || years > 3)
    return { accepted: false, reason: "Enter a valid weekly wage and contract term." };
  if (years > terms.maxYears) return { accepted: false, reason: "The board declined the term and will only commit to " + terms.maxYears + " years for this appointment." };
  const roundedWage = Math.round(wage / 250) * 250;
  const ceiling = Math.round(terms.baseWage * (1 + Math.max(0, .12 - Math.max(0, attempts) * .04) - (years === 3 ? .05 : 0)) / 250) * 250;
  if (roundedWage < Math.round(terms.baseWage * .65 / 250) * 250 || roundedWage > ceiling)
    return { accepted: false, reason: "The board declined the wage proposal. A longer deal limits its wage flexibility." };
  return { accepted: true, reason: "The board accepted your proposed terms.", wage: roundedWage };
}
