import type { Player } from "./game";
import type { getSquadNeeds } from "./season-planning";
import { scoutingReportAge } from "./scouting-report-age";

type TargetReport = {
  currentAbility: number; potential: number; availableDate?: string;
  confidence?: number; recommendation?: "Consider" | "Monitor" | "Pass";
  injuryConcerns?: string;
};

export function assessScoutingTarget(report: TargetReport, position: Player["position"] | undefined, needs: ReturnType<typeof getSquadNeeds>, today: string) {
  const need = needs.find(n => n.position === position);
  const priority = need?.priority === "Critical" ? 18 : need?.priority === "Review contracts" ? 8 : 0;
  const age = scoutingReportAge(report.availableDate, today);
  const freshness = age.days === null ? .55 : Math.max(.55, 1 - age.days / 730);
  const confidence = Number.isFinite(report.confidence) ? Math.max(0, Math.min(100, report.confidence!)) : 50;
  const evidenceWeight = .75 + confidence / 400;
  const concern = /elevated injury risk|currently recovering/i.test(report.injuryConcerns ?? "") ? 7 : 0;
  const recommendation = report.recommendation === "Pass" ? 10 : 0;
  const score = (report.currentAbility * .65 + report.potential * .35) * freshness * evidenceWeight + priority - concern - recommendation;
  const reasons = [
    need?.priority === "Critical" ? "Critical squad gap" : need?.priority === "Review contracts" ? "Contract cover needed" : undefined,
    confidence < 70 ? "Limited confidence" : undefined,
    age.stale ? "Refresh report" : undefined,
    concern ? "Fitness concern" : undefined,
    recommendation ? "Scout advises against" : undefined,
  ].filter((reason): reason is string => Boolean(reason));
  return { score, reasons: reasons.length ? reasons : ["No flagged concerns"] };
}

export function rankScoutingTarget(report: TargetReport, position: Player["position"] | undefined, needs: ReturnType<typeof getSquadNeeds>, today: string) {
  return assessScoutingTarget(report, position, needs, today).score;
}

/** Only completed reports can inform recommendations; prefer the latest dated assessment. */
export function latestScoutingReports<T extends { playerId: string; availableDate?: string; season: number; round: number }>(reports: readonly T[], today: string): T[] {
  const latest = new Map<string, T>();
  const newer = (a: T, b: T) => a.availableDate && b.availableDate ? a.availableDate >= b.availableDate : a.availableDate ? true : b.availableDate ? false : a.season > b.season || a.season === b.season && a.round >= b.round;
  for (const report of reports) {
    if (report.availableDate && report.availableDate > today) continue;
    const previous = latest.get(report.playerId);
    if (!previous || newer(report, previous)) latest.set(report.playerId, report);
  }
  return [...latest.values()];
}
