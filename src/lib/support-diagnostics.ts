
import type { Career } from "./game";

/** Support export deliberately excludes names, identifiers, messages and account data. */
export function getSupportDiagnostics(career: Career, workspace: string) {
  return {
    format: 1,
    workspace: /^[a-z-]{1,40}$/.test(workspace) ? workspace : "unknown",
    season: career.season,
    round: career.round,
    mode: career.ownershipCareer ? "ownership" : career.unemployed ? "unemployed" : "manager",
    records: { clubs: career.clubs.length, players: career.players.length, fixtures: career.fixtures.length,
      completedFixtures: career.fixtures.filter(f => f.played).length },
    saveFeatures: { scouting: !!career.scoutingReports, matchArchive: !!career.matchArchive, editorAudit: !!career.editorAudit },
  };
}
