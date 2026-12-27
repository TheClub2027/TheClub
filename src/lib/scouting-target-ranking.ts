import type { Player } from "./game";
import type { getSquadNeeds } from "./season-planning";
import { scoutingReportAge } from "./scouting-report-age";

export function rankScoutingTarget(report: { currentAbility: number; potential: number; availableDate?: string }, position: Player["position"] | undefined, needs: ReturnType<typeof getSquadNeeds>, today: string) {
  const need = needs.find(n => n.position === position);
  const priority = need?.priority === "Critical" ? 18 : need?.priority === "Review contracts" ? 8 : 0;
  const age = scoutingReportAge(report.availableDate, today);
  const uncertainty = age.days === null ? 0.55 : Math.max(0.55, 1 - age.days / 730);
  return (report.currentAbility * .65 + report.potential * .35) * uncertainty + priority;
}
