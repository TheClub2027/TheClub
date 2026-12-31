import type { TacticalPhasePlan } from "./game";

/** Stable personal traits keep the same person consistent across saves and decisions. */
export function stakeholderTraits(id: string) {
  const hash = (salt: string) => {
    let n = 2166136261;
    for (const ch of `${id}:${salt}`) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0;
    return 25 + n % 61;
  };
  return { ambition: hash("ambition"), patience: hash("patience"), risk: hash("risk"), loyalty: hash("loyalty"), evidence: hash("evidence") };
}

export type StakeholderMatchEvidence = {
  result: "win" | "draw" | "loss"; ownReputation: number; opponentReputation: number;
  home: boolean; xg?: number; xga?: number; possession?: number;
  goals?: number; conceded?: number; shotsOnTarget?: number; shotsOnTargetAgainst?: number; injuries?: number; dismissals?: number;
};

export type SupporterTacticalEvidence = { fixtureId: string; system: string; xg: number; xga: number; possession: number; result: "win" | "draw" | "loss" };
export type SupporterTacticalReview = { matches: SupporterTacticalEvidence[]; signal: "exposed" | "sterile" | "effective" | null };

/** Public scrutiny reflects expectations and the quality of the performance. */
export function mediaMatchResponse(e: StakeholderMatchEvidence) {
  const expectation = Math.max(-1, Math.min(1, (e.ownReputation - e.opponentReputation + (e.home ? 5 : -3)) / 25));
  const process = e.xg == null || e.xga == null ? 0 : Math.max(-1, Math.min(1, (e.xg - e.xga) / 2));
  const outcome = e.result === "win" ? 1 : e.result === "loss" ? -1 : 0;
  const scrutiny = Math.max(-12, Math.min(16, (e.result === "win" ? -8 : e.result === "draw" ? 4 : 12)
    + (expectation - outcome) * 3 - process * 3));
  const sentiment = Math.round(Math.max(-6, Math.min(6, outcome * 3 - expectation * 1.5 + process * 1.5)) * 10) / 10;
  return { scrutiny: Math.round(scrutiny * 10) / 10, sentiment };
}

/** Supporters judge a repeated pattern in the current system, alongside the result. */
export function reviewSupporterTactics(previous: SupporterTacticalReview | undefined, match: SupporterTacticalEvidence) {
  if (previous?.matches.some(m => m.fixtureId === match.fixtureId)) return { review: previous, change: 0, changed: false };
  const matches = [...(previous?.matches ?? []).filter(m => m.system === match.system), match].slice(-3);
  const exposed = matches.filter(m => m.xga >= 1.5 && m.xga > m.xg + .4).length;
  const sterile = matches.filter(m => m.possession >= 55 && m.xg < 1.1).length;
  const effective = matches.filter(m => m.xg >= 1.5 && m.xg > m.xga + .5 && m.result !== "loss").length;
  const signal = matches.length < 3 ? null : exposed >= 2 ? "exposed" as const : sterile >= 2 ? "sterile" as const : effective >= 2 ? "effective" as const : null;
  const change = signal === "exposed" ? -.8 : signal === "sterile" ? -.5 : signal === "effective" ? .6 : 0;
  return { review: { matches, signal } satisfies SupporterTacticalReview, change, changed: signal !== (previous?.signal ?? null) };
}

export function boardMemberMatchResponse(id: string, role: string, confidence: number, e: StakeholderMatchEvidence) {
  const t = stakeholderTraits(id);
  const expected = Math.max(-1, Math.min(1, (e.ownReputation - e.opponentReputation + (e.home ? 5 : -3)) / 25));
  const outcome = e.result === "win" ? 1 : e.result === "loss" ? -1 : 0;
  const process = e.xg == null || e.xga == null ? 0 : Math.max(-1, Math.min(1, (e.xg - e.xga) / 2));
  const processWeight = /sport|football|technical/i.test(role) ? 1.4 : /finance|owner|chair/i.test(role) ? .7 : 1;
  const delta = (outcome - expected * .55) * (2 + t.ambition / 45) + process * t.evidence / 85 * processWeight
    + (outcome < 0 ? (t.patience - 55) / 65 : 0);
  return Math.round(Math.max(0, Math.min(100, confidence + Math.max(-6, Math.min(5, delta)))) * 10) / 10;
}

export function investorMatchResponse(id: string, constituency: string, satisfaction: number, e: StakeholderMatchEvidence) {
  const traits = stakeholderTraits(id);
  const expected = Math.max(-1, Math.min(1, (e.ownReputation - e.opponentReputation + (e.home ? 5 : -3)) / 25));
  const result = e.result === "win" ? 1 : e.result === "loss" ? -1 : 0;
  const process = e.xg == null || e.xga == null ? 0 : Math.max(-1, Math.min(1, (e.xg - e.xga) / 2));
  const trust = /trust|supporter/i.test(constituency);
  const delta = (result - expected * .55) * (trust ? 1.5 + traits.ambition / 45 : .5 + traits.ambition / 100)
    + process * traits.evidence / (trust ? 90 : 140) + (result < 0 ? (traits.patience - 55) / 90 : 0);
  return Math.round(Math.max(0, Math.min(100, satisfaction + Math.max(-4, Math.min(4, delta)))) * 10) / 10;
}

export function stakeholderMatchResponse(e: StakeholderMatchEvidence, boardIds: readonly string[]) {
  const expected = Math.max(-1, Math.min(1, (e.ownReputation - e.opponentReputation + (e.home ? 5 : -3)) / 25));
  const outcome = e.result === "win" ? 1 : e.result === "loss" ? -1 : 0;
  const process = e.xg == null || e.xga == null ? 0 : Math.max(-1, Math.min(1, (e.xg - e.xga) / 2));
  const members = boardIds.map(id => {
    const traits = stakeholderTraits(id);
    const delta = (outcome - expected * 0.55) * (2 + traits.ambition / 45)
      + process * (traits.evidence / 85) + (outcome < 0 ? (traits.patience - 55) / 65 : 0);
    return { id, delta };
  });
  const raw = members.length ? members.reduce((sum, m) => sum + m.delta, 0) / members.length
    : outcome * 2.5 - expected * 1.1 + process * 0.7;
  return Math.round(Math.max(-6, Math.min(5, raw)) * 10) / 10;
}

export function staffMatchResponse(id: string, role: string, morale: number, e: StakeholderMatchEvidence) {
  const t = stakeholderTraits(id);
  const result = e.result === "win" ? 1 : e.result === "loss" ? -1 : 0;
  const process = e.xg == null || e.xga == null ? 0 : Math.max(-1, Math.min(1, (e.xg - e.xga) / 2));
  const coaching = /coach|manager/i.test(role);
  const bounded = (n: number) => Math.max(-1, Math.min(1, n));
  let specialty = coaching ? process : 0;
  if (/defend|goalkeep|keeper/i.test(role) && e.xga != null) specialty = bounded((1.25 - e.xga) / 1.25);
  else if (/attack|counter/i.test(role) && e.xg != null) specialty = bounded((e.xg - 1.25) / 1.25);
  else if (/possession|midfield/i.test(role) && e.possession != null) specialty = bounded((e.possession - 50) / 20);
  else if (/fitness|physio|scientist/i.test(role)) specialty = e.injuries == null ? 0 : bounded(0.35 - e.injuries * .65);
  else if (/scout|recruitment|analyst/i.test(role)) specialty = process * .35;
  const response = result * (coaching ? 0.45 + t.ambition / 100 : .2 + t.ambition / 250)
    + specialty * t.evidence / 70 + (result < 0 ? (t.patience - 55) / 100 : 0);
  return Math.round(Math.max(0, Math.min(100, morale + response)) * 10) / 10;
}

/** A strained lead can still deliver, but sustained low morale reduces delegated effectiveness. */
export function staffMoraleAdjustment(morale: number | undefined) {
  return morale == null ? 0 : Math.max(-5, Math.min(3, Math.round((morale - 65) / 7)));
}

/** Staff respond to changes in their workload according to patience and ambition. */
export function staffResponsibilityResponse(id: string, morale: number | undefined, workloadAfter: number, assigned: boolean) {
  const traits = stakeholderTraits(id);
  const delta = assigned ? (traits.ambition - 45) / 25 - Math.max(0, workloadAfter - 2) * (100 - traits.patience) / 35
    : Math.max(0, workloadAfter >= 2 ? 2 : 0) - Math.max(0, traits.ambition - 65) / 20;
  return Math.round(Math.max(0, Math.min(100, (morale ?? 65) + delta)) * 10) / 10;
}

export function boardTransferResponse(id: string, role: string, confidence: number, evidence: {
  kind: "sale" | "signing"; rating: number; clubReputation: number; fee: number; balance: number; debt: number; captain: boolean;
}) {
  const t = stakeholderTraits(id);
  const financial = evidence.balance < 0 || evidence.debt > Math.max(4_000_000, evidence.clubReputation * 100_000) ? 1.5 : .6;
  const money = evidence.kind === "sale" ? Math.min(2, evidence.fee / Math.max(100_000, evidence.clubReputation * 35_000))
    : -Math.min(2, evidence.fee / Math.max(100_000, evidence.clubReputation * 35_000));
  const football = evidence.kind === "sale" ? -Math.max(0, (evidence.rating - evidence.clubReputation) / 12) - (evidence.captain ? 1.5 : 0)
    : (evidence.rating - evidence.clubReputation) / 14;
  const financeRole = /finance|owner|chair/i.test(role);
  const delta = (financeRole ? money * financial + football * .35 : football + money * .3)
    * (.65 + t.evidence / 150) + (financeRole ? 0 : (t.risk - 55) / 80);
  return Math.round(Math.max(0, Math.min(100, confidence + Math.max(-4, Math.min(4, delta)))) * 10) / 10;
}

/** A manager can value the performance even when the score is misleading. */
export function adaptiveCoachingIntent(id: string, difference: number, minute: number, evidence?: { xg: number; xga: number; possession: number }) {
  const t = stakeholderTraits(id);
  if (difference < 0 && evidence && evidence.xg > evidence.xga + 0.7 && minute <= 60 && t.patience >= 50) return "persist" as const;
  if (difference > 0 && evidence && evidence.xga > evidence.xg + 0.7 && t.risk < 65) return "stabilise" as const;
  if (difference < 0) return "chase" as const;
  if (difference > 0) return "protect" as const;
  return "assess" as const;
}

/** Adapt the proposed plan to the observed matchup while retaining the manager's risk tolerance. */
export function respondToMatchEvidence(id: string, proposed: TacticalPhasePlan, current: TacticalPhasePlan, opponent: TacticalPhasePlan,
  intent: ReturnType<typeof adaptiveCoachingIntent>, evidence: { xg: number; xga: number; possession: number }): TacticalPhasePlan {
  const traits = stakeholderTraits(id);
  if (intent === "persist") return current;
  if (intent === "stabilise") return { ...proposed, transition: "Hold shape", offBall: "Mid block" };
  if (opponent.offBall === "High press" && current.onBall === "Patient build-up" && evidence.xga > evidence.xg + .4 && traits.risk >= 40)
    return { ...proposed, onBall: "Direct play", transition: "Release quickly" };
  return proposed;
}

export function matchDeskAnalysis(e: { xg: number; xga: number; possession: number; goals: number; conceded: number; style?: string }, personality: string) {
  const stats = `${Math.round(e.possession)}% possession and ${e.xg.toFixed(1)} xG against ${e.xga.toFixed(1)} xGA`;
  const angle = (angles: Record<string, string>, fallback: string) => angles[personality] ?? fallback;
  if (e.xga >= 1.5 && e.xga > e.xg + .5) return `The side recorded ${stats}. ${angle({
    Supportive: "There is work to do on limiting chances, although the score alone cannot tell the whole story.",
    Investigative: "The key question is where the defensive protection broke down.",
    Critical: "The team allowed the better chances and must find a way to protect its defence.",
    Sensationalist: "The numbers put the defence firmly in the spotlight."
  }, "The chance balance raises questions about how the team protected its defence.")}`;
  if (e.possession >= 55 && e.xg < 1) return `Despite ${stats}, the team struggled to turn control into clear chances. ${angle({
    Supportive: "The next step is finding a sharper final pass.",
    Investigative: "It is worth examining where the passing sequences lost their threat.",
    Critical: "Possession alone was not enough to trouble the opposition.",
    Sensationalist: "All that of the ball, and so little to show for it."
  }, "The final third remains an area to review.")}`;
  if (e.xg >= e.xga + .7 && e.goals <= e.conceded) return `The result fell short of the chance balance: ${stats}. ${angle({
    Supportive: "The chance creation offers something to build on.",
    Investigative: "Finishing and the quality of the chances deserve a closer look.",
    Critical: "The side must turn its chances into goals.",
    Sensationalist: "A missed opportunity for the side with the better chances."
  }, "Finishing and the quality of the chances deserve a closer look.")}`;
  const assessment = e.style === "Possession" && e.possession >= 55 ? "The possession approach delivered sustained control." : "The next assessment will be how consistently the side can repeat that performance.";
  return `The match produced ${stats}. ${angle({
    Supportive: assessment,
    Investigative: "The next question is which patterns created the chances.",
    Critical: "The side will need to show it can repeat this chance balance.",
    Sensationalist: `The score finished ${e.goals}–${e.conceded}, with the underlying numbers now in focus.`
  }, assessment)}`;
}
