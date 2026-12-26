import type { Career } from "./game";

/** Check the save envelope before running the much heavier career migration. */
export function parseCareerBackup(text: string): Career {
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error("This file is not valid JSON."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("This file is not a career backup.");
  const data = value as Record<string, unknown>;
  if (typeof data.id !== "string" || !data.id || typeof data.manager !== "string" || !data.manager.trim()
    || typeof data.clubId !== "string" || !data.clubId || !Number.isInteger(data.season)
    || !Array.isArray(data.clubs) || !Array.isArray(data.players) || !Array.isArray(data.fixtures)) {
    throw new Error("This file is missing the career, club, player or fixture data.");
  }
  if (!data.clubs.some((club: unknown) => club !== null && typeof club === "object" && (club as { id?: unknown }).id === data.clubId)) {
    throw new Error("The managed club could not be found in this backup.");
  }
  if (data.clubs.some((club: unknown) => !club || typeof club !== "object" || typeof (club as { id?: unknown }).id !== "string")
    || data.players.some((player: unknown) => !player || typeof player !== "object" || typeof (player as { id?: unknown }).id !== "string")
    || data.fixtures.some((fixture: unknown) => !fixture || typeof fixture !== "object" || typeof (fixture as { id?: unknown }).id !== "string")) {
    throw new Error("This backup contains incomplete club, player or fixture records.");
  }
  return data as unknown as Career;
}
