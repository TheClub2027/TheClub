import type { AreaScoutingAssignment } from "./game";

export type ScoutingCoverageRecord = Pick<AreaScoutingAssignment, "clubId" | "scope" | "targetId" | "availableDate">;

/** Keep the most recent completed survey per club and target after the
 * assignment inbox is trimmed. Coverage can be reconstructed from these dates. */
export function mergeScoutingCoverageHistory(
  history: readonly ScoutingCoverageRecord[] | undefined,
  assignments: readonly AreaScoutingAssignment[] | undefined,
): ScoutingCoverageRecord[] {
  const records = new Map<string, ScoutingCoverageRecord>();
  const add = (r: ScoutingCoverageRecord) => {
    if (!r || typeof r.clubId !== "string" || typeof r.targetId !== "string" ||
      !["academy", "programme", "region", "continent", "nation", "league"].includes(r.scope) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.availableDate ?? "")) return;
    const key = JSON.stringify([r.clubId, r.scope, r.targetId]);
    if (!records.has(key) || records.get(key)!.availableDate < r.availableDate)
      records.set(key, { clubId: r.clubId, scope: r.scope, targetId: r.targetId, availableDate: r.availableDate });
  };
  for (const record of history ?? []) add(record);
  for (const assignment of assignments ?? []) if (assignment?.status === "Complete") add(assignment);
  return [...records.values()];
}
