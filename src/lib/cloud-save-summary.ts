import type { CareerSaveSummary } from "./career-save-store";

export function readCloudSaveSummary(row: {
  career_id: string;
  save_summary: unknown;
  updated_at: string;
}): CareerSaveSummary {
  const summary = row.save_summary as Partial<CareerSaveSummary> | null;
  if (!summary || summary.id !== row.career_id || typeof summary.manager !== "string"
    || typeof summary.club !== "string" || typeof summary.country !== "string"
    || typeof summary.season !== "number" || typeof summary.round !== "number") {
    throw new Error("A cloud career summary is incomplete. Check that the save migration has been applied.");
  }
  return { ...summary, id: row.career_id, manager: summary.manager, club: summary.club,
    country: summary.country, season: summary.season, round: summary.round, updatedAt: row.updated_at };
}

/** PostgREST limits each response. Read every page of the lightweight library. */
export async function collectCloudSavePages<T>(read: (start: number, end: number) => Promise<T[]>, pageSize = 500): Promise<T[]> {
  const result: T[] = [];
  for (let start = 0; ; start += pageSize) {
    const page = await read(start, start + pageSize - 1);
    result.push(...page);
    if (page.length < pageSize) return result;
  }
}
