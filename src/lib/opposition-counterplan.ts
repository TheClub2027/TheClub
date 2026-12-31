
import type { OppositionEvidence } from "./opposition-evidence";
import type { FootballStyle } from "./game";
/** Recommendations are hypotheses from observed setups. */
export function oppositionCounterplan(style: FootballStyle, evidence: OppositionEvidence, familiarity: number) {
  const sample = evidence.tacticalMatches;
  const confidence = sample >= 3 && evidence.consistency >= 60 ? "Moderate" : "Low";
  const plan = style === "Possession"
    ? { approach: "Press their build-up", tradeOff: "A higher press can expose space behind midfield and increase fatigue." }
    : style === "High press"
    ? { approach: "Break the press", tradeOff: "Direct exits can reduce possession and leave the front line isolated." }
    : { approach: "Protect against counters", tradeOff: "A deeper rest defence can reduce attacking support." };
  return { ...plan, confidence, sample, familiarity: Math.round(Math.max(0, Math.min(100, familiarity))),
    caution: familiarity < 60 ? "Limited familiarity may reduce execution." : "Maintain familiar roles where possible." };
}
