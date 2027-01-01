import { getClubArchiveProfile, type Career } from "./game";

export type EditorChange = { area: string; name: string; field: string; before: string; after: string };
const clubFields = ["name", "shortName", "city", "country", "region", "reputation", "balance", "transferBudget", "wageBudget", "debt", "sponsor", "sponsorAnnual", "scoutingBudget", "ownerWealth", "ticketPrice", "matchdayPrices", "sponsorContracts", "nickname", "badge", "rivals", "history", "trainingCulture", "dna", "aiTactics", "colors", "academyLevel", "trainingLevel", "scoutLevel", "targetPosition", "managerSackingPoint", "foundedYear", "boardTrust", "supporterConfidence", "bio", "stadium"] as const;
const playerFields = ["name", "clubId", "position", "detailedPosition", "secondaryPositions", "age", "nationality", "overall", "potential", "wage", "contractYears", "contractTerms", "attributes", "attributeAdjustments", "editorPositionOrder", "detailedPositionProficiency", "editorSellingPrice", "value", "squadLevel", "morale", "condition", "preferredFoot", "preferredFlank", "dateOfBirth", "birthPlace", "injury", "injuryWeeksRemaining", "transferListed", "loanListed", "trainingFocus", "personality", "professionalism", "leadership", "overallProgress", "contractRole", "seasonStats", "careerStats", "internationalCaps", "internationalGoals", "yellowCardsThisSeason", "suspensionMatchesRemaining"] as const;
function display(value: unknown): string {
  if (value == null) return "None";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
export function getEditorChanges(before: Career, after: Career): EditorChange[] {
  if (before === after) return [];
  const changes: EditorChange[] = [];
  function compare<T extends { id: string; name: string }>(area: string, old: T[], next: T[], fields: readonly string[]) {
    const previous = new Map(old.map(x => [x.id, x]));
    for (const record of next) {
      const prior = previous.get(record.id);
      if (prior === record) continue;
      if (!prior) { changes.push({ area, name: record.name, field: "Record", before: "Absent", after: "Added" }); continue; }
      for (const field of fields) {
        const a = display((prior as unknown as Record<string, unknown>)[field]);
        const b = display((record as unknown as Record<string, unknown>)[field]);
        if (a !== b) changes.push({ area, name: record.name, field, before: a, after: b });
      }
      previous.delete(record.id);
    }
    const ids = new Set(next.map(x => x.id));
    for (const record of old) if (!ids.has(record.id)) changes.push({ area, name: record.name, field: "Record", before: "Present", after: "Removed" });
  }
  const oldOverrides = Object.values(before.editorClubOverrides ?? {});
  const newOverrides = Object.values(after.editorClubOverrides ?? {});
  const materialised = newOverrides.filter(c => !before.clubs.some(x => x.id === c.id) && !oldOverrides.some(x => x.id === c.id));
  compare("Club", [...before.clubs, ...oldOverrides, ...materialised.map(c => getClubArchiveProfile(before, c.id))], [...after.clubs, ...newOverrides], clubFields);
  compare("Player", before.players, after.players, playerFields);
  // Staff and competition editors may alter nested records.
  if (before.clubs !== after.clubs) {
    const old = new Map(before.clubs.map(c => [c.id, c]));
    for (const c of after.clubs) {
      const prior = old.get(c.id);
      if (prior && JSON.stringify(prior.staff) !== JSON.stringify(c.staff)) changes.push({ area: "Staff", name: c.name, field: "Appointments", before: "Previous staff records", after: "Updated staff records" });
    }
  }
  if (JSON.stringify(before.pendingCompetitionRules) !== JSON.stringify(after.pendingCompetitionRules)) changes.push({ area: "Competition", name: "World rules", field: "Pending rules", before: "Previous pending rules", after: "Updated pending rules" });
  if (JSON.stringify(before.competitionRules) !== JSON.stringify(after.competitionRules)) changes.push({ area: "Competition", name: "World rules", field: "Rules", before: "Previous rules", after: "Updated rules" });
  return changes;
}
export function validateEditorChanges(career: Career): string[] {
  const errors: string[] = [];
  for (const club of [...career.clubs, ...Object.values(career.editorClubOverrides ?? {})]) {
    if (!club.name.trim()) errors.push("Club name cannot be empty.");
    if (["balance", "transferBudget", "wageBudget", "debt"].some(key => !Number.isFinite(Number(club[key as "balance"])))) errors.push(club.name + " has an invalid financial value.");
  }
  return errors.slice(0, 10);
}
