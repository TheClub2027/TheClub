import type { TacticalPhasePlan } from "./game";

export type ConditionalTacticRule = {
  id: string;
  enabled: boolean;
  fromMinute: number;
  score: "Winning" | "Drawing" | "Losing" | "Any";
  dismissals?: "Any" | "Our red card" | "Their red card" | "Either red card" | "No red cards";
  plan: TacticalPhasePlan;
};

export function normalizeConditionalTactics(value: unknown): ConditionalTacticRule[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.slice(0, 5).flatMap(raw => {
    if (!raw || typeof raw !== "object") return [];
    const rule = raw as Partial<ConditionalTacticRule>;
    if (typeof rule.id !== "string" || !rule.id || ids.has(rule.id) || !rule.plan
      || !["Winning", "Drawing", "Losing", "Any"].includes(rule.score ?? "")
      || (rule.dismissals !== undefined && !["Any", "Our red card", "Their red card", "Either red card", "No red cards"].includes(rule.dismissals))
      || !["Patient build-up", "Quick combinations", "Direct play", "Play through the press", "Overload the flanks", "Switch play early"].includes(rule.plan.onBall)
      || !["Counter-press", "Counter-attack", "Regroup", "Hold shape", "Release quickly", "Secure possession"].includes(rule.plan.transition)
      || !["High press", "Mid block", "Low block", "Press on goal kicks", "Force play wide", "Protect the centre"].includes(rule.plan.offBall)) return [];
    ids.add(rule.id);
    return [{ id: rule.id, enabled: rule.enabled !== false, fromMinute: Math.max(0, Math.min(89, Math.floor(Number.isFinite(rule.fromMinute) ? rule.fromMinute! : 60))),
      score: rule.score!, ...(rule.dismissals && rule.dismissals !== "Any" ? { dismissals: rule.dismissals } : {}), plan: { ...rule.plan } }];
  });
}

/** The first matching rule takes priority. Rules are evaluated at passage boundaries. */
export function selectConditionalTactic(rules: ConditionalTacticRule[], minute: number, goalDifference: number, cards = { ours: false, theirs: false }) {
  return rules.find(rule => rule.enabled && minute >= rule.fromMinute &&
    (!rule.dismissals || rule.dismissals === "Any" || (rule.dismissals === "Our red card" ? cards.ours : rule.dismissals === "Their red card" ? cards.theirs : rule.dismissals === "Either red card" ? cards.ours || cards.theirs : !cards.ours && !cards.theirs)) &&
    (rule.score === "Any" || (rule.score === "Winning" ? goalDifference > 0 : rule.score === "Losing" ? goalDifference < 0 : goalDifference === 0)));
}

export function nextConditionalTacticBoundary(rules: ConditionalTacticRule[], minute: number, proposedEnd: number) {
  // Preserve scheduled interval decisions even after an instruction splits a passage.
  const checkpoints = [45, 60, 75, 90].filter(value => value > minute);
  return Math.min(proposedEnd, ...checkpoints, ...rules.filter(rule => rule.enabled && rule.fromMinute > minute).map(rule => rule.fromMinute));
}
