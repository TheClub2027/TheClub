export type OutcomeKind = "Scouting budget" | "Ticket price" | "Training culture";
export type DecisionOutcome = {
  id: string; clubId: string; date: string; kind: OutcomeKind; subject: string;
  immediate: string; reviewDate: string; reviewed?: string; baseline?: OutcomeEvidence;
};
export type OutcomeEvidence = { balance: number; boardTrust: number; supporterConfidence: number; scoutingBudget?: number; transferBudget?: number; trainingCulture?: string };

/** Stable, bounded records allow a decision to be reviewed across save/load. */
export function appendOutcome(history: readonly DecisionOutcome[], input: Omit<DecisionOutcome, "id" | "reviewDate">): DecisionOutcome[] {
  const base = `${input.clubId}:${input.date}:${input.kind}:${input.subject}`;
  let sequence = 0;
  while (history.some(item => item.id === `${base}:${sequence}`)) sequence++;
  const reviewDate = new Date(Date.parse(input.date + "T12:00:00Z") + 14 * 86400000).toISOString().slice(0,10);
  return [...history, { ...input, id: `${base}:${sequence}`, reviewDate }].slice(-300);
}

export function reviewOutcomes(history: readonly DecisionOutcome[], date: string, evidence: OutcomeEvidence) {
  const change = (current: number, previous: number) => {
    const delta = Math.round(current - previous);
    return delta > 0 ? ` (+${delta})` : delta < 0 ? ` (${delta})` : " (unchanged)";
  };
  return history.map(item => item.reviewed || item.reviewDate > date ? item : {
    ...item, reviewed: item.kind === "Scouting budget"
      ? `Review: scouting £${(evidence.scoutingBudget ?? 0).toLocaleString("en-GB")}, transfers £${(evidence.transferBudget ?? 0).toLocaleString("en-GB")}${item.baseline && evidence.scoutingBudget !== undefined && item.baseline.scoutingBudget !== undefined ? ` · scouting change${change(evidence.scoutingBudget, item.baseline.scoutingBudget)}` : ""}.`
      : item.kind === "Training culture" ? `Review: current training culture ${evidence.trainingCulture ?? "Balanced"}; board confidence ${evidence.boardTrust}/100.`
      : `Review: cash £${Math.round(evidence.balance).toLocaleString("en-GB")}, board confidence ${evidence.boardTrust}/100${item.baseline ? change(evidence.boardTrust, item.baseline.boardTrust) : ""}, supporter confidence ${evidence.supporterConfidence}/100${item.baseline ? change(evidence.supporterConfidence, item.baseline.supporterConfidence) : ""}.`,
  });
}
