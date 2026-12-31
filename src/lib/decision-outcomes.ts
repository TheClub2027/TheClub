export type OutcomeKind = "Scouting budget" | "Ticket price" | "Training culture" | "Manager promise" | "Contract agreement" | "Facility investment";
export type DecisionOutcome = {
  id: string; clubId: string; date: string; kind: OutcomeKind; subject: string;
  immediate: string; reviewDate: string; reviewed?: string; baseline?: OutcomeEvidence; projectName?: string; projectId?: string; projectTargets?: string[];
};
export type OutcomeEvidence = { balance: number; boardTrust: number; supporterConfidence: number; scoutingBudget?: number; transferBudget?: number; trainingCulture?: string; attendance?: number; homeMatches?: number; scoutingReports?: number; averageCondition?: number; injuredPlayers?: number; facilityLevels?: number; promisesKept?: number; promisesBroken?: number; playerMorale?: number; stadiumCapacity?: number; activeProjectName?: string; activeProjectId?: string; projectWeeksLeft?: number; stadiumMetrics?: Record<string, number> };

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
  return history.map(item => item.reviewed || item.reviewDate > date || (item.projectId ? evidence.activeProjectId === item.projectId : item.projectName && evidence.activeProjectName === item.projectName) ? item : {
    ...item, reviewed: item.kind === "Manager promise"
      ? "Review after 14 days: " + (evidence.promisesKept ?? 0) + " promises kept and " + (evidence.promisesBroken ?? 0) + " broken across the club. Individual deadlines still apply."
      : item.kind === "Contract agreement" ? "Review after 14 days: player morale evidence pending."
      : item.kind === "Facility investment" && item.projectName ? "Project complete: stadium capacity " + (evidence.stadiumCapacity?.toLocaleString("en-GB") ?? "unavailable") + (item.baseline?.stadiumCapacity !== undefined && evidence.stadiumCapacity !== undefined ? change(evidence.stadiumCapacity, item.baseline.stadiumCapacity) : "") + (item.projectTargets?.length ? " · " + item.projectTargets.map(key => key + " " + (evidence.stadiumMetrics?.[key] ?? "unavailable") + (item.baseline?.stadiumMetrics?.[key] !== undefined && evidence.stadiumMetrics?.[key] !== undefined ? change(evidence.stadiumMetrics[key], item.baseline.stadiumMetrics[key]) : "")).join(", ") : "") + " · cash £" + Math.round(evidence.balance).toLocaleString("en-GB") + ". Other activity may affect cash."
      : item.kind === "Facility investment" ? "Review after 14 days: facility levels " + (evidence.facilityLevels ?? "unavailable") + "."
      : item.kind === "Scouting budget"
      ? `Review after 14 days: ${evidence.scoutingReports !== undefined && item.baseline?.scoutingReports !== undefined ? `${Math.max(0, evidence.scoutingReports - item.baseline.scoutingReports)} additional reports recorded · ` : ""}scouting £${(evidence.scoutingBudget ?? 0).toLocaleString("en-GB")}, transfers £${(evidence.transferBudget ?? 0).toLocaleString("en-GB")}${item.baseline && evidence.scoutingBudget !== undefined && item.baseline.scoutingBudget !== undefined ? ` · scouting change${change(evidence.scoutingBudget, item.baseline.scoutingBudget)}` : ""}.`
      : item.kind === "Training culture" ? `Review after 14 days: training culture ${evidence.trainingCulture ?? "Balanced"}; ${evidence.averageCondition !== undefined ? `average condition ${evidence.averageCondition}%${item.baseline?.averageCondition !== undefined ? change(evidence.averageCondition, item.baseline.averageCondition) : ""}; ` : ""}${evidence.injuredPlayers !== undefined ? `${evidence.injuredPlayers} currently injured; ` : ""}board confidence ${evidence.boardTrust}/100.`
      : `Review after 14 days: ${evidence.homeMatches !== undefined && item.baseline?.homeMatches !== undefined ? `${Math.max(0, evidence.homeMatches - item.baseline.homeMatches)} home matches, ${Math.max(0, (evidence.attendance ?? 0) - (item.baseline.attendance ?? 0))} spectators recorded · ` : ""}cash £${Math.round(evidence.balance).toLocaleString("en-GB")}, board confidence ${evidence.boardTrust}/100${item.baseline ? change(evidence.boardTrust, item.baseline.boardTrust) : ""}, supporter confidence ${evidence.supporterConfidence}/100${item.baseline ? change(evidence.supporterConfidence, item.baseline.supporterConfidence) : ""}.`,
  });
}
