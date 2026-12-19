import type { AcademyRecord, Player } from "./game";

/** Seed the historical training records of newly generated first-team players.
 * Existing saves and newly signed players retain their actual recorded history.
 */
export function seedInitialTrainingHistory(player: Player, trainingClubId: string | null): Player {
  if (!trainingClubId || !player.clubId || player.age < 18) return player;
  const records: AcademyRecord[] = [16, 17, 18].map(age => ({
    season: 1 + age - player.age,
    age,
    squadLevel: age < 18 ? "U18" : "Reserves",
    academyLevel: 2,
    clubId: trainingClubId,
  }));
  return { ...player, academyHistory: records };
}
