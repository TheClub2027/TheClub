import { isPublicSeniorProfile } from "./player-knowledge";
import type { WorldPlayerDetail } from "./world-database";

/** Explicit allowlist for public player responses. Never spread a simulation record. */
export function publicPlayerProfile(player: WorldPlayerDetail) {
  return {
    id: player.id, name: player.name, age: player.age, nationality: player.nationality,
    clubId: player.clubId, clubName: player.clubName, position: player.position,
    preferredPosition: Object.entries(player.detailedPositionProficiency).sort((a,b) => b[1]-a[1])[0]?.[0] ?? player.position,
    ability: isPublicSeniorProfile(player) ? player.overall : null,
  };
}
