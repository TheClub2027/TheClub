import type { DetailedPosition, Player } from "./game";

export const DEPTH_UNITS: readonly { name: string; positions: readonly DetailedPosition[] }[] = [
  { name: "Goalkeepers", positions: ["GK", "SGK"] },
  { name: "Centre-backs", positions: ["DC", "WCB"] },
  { name: "Full-backs", positions: ["DL", "DR"] },
  { name: "Central midfield", positions: ["CDM", "CM"] },
  { name: "Attacking midfield", positions: ["CAM", "CAP"] },
  { name: "Wide attack", positions: ["LW", "RW", "LF", "RF"] },
  { name: "Strikers", positions: ["ST", "DST", "Po", "F9"] },
];

export type DepthPosition = { position: DetailedPosition; proficiency: number };
export type DepthCandidate = {
  player: Player;
  position: DetailedPosition;
  proficiency: number;
  selected: boolean;
  available: boolean;
};

export function reviewSquadDepth(
  players: readonly Player[],
  lineup: readonly string[],
  positionsFor: (player: Player) => readonly DepthPosition[],
  unavailable: (player: Player) => boolean,
) {
  const selected = new Set(lineup);
  const profiles = players.filter(p => !p.retired && p.age >= 16).map(player => ({
    player, positions: positionsFor(player), available: !unavailable(player),
    selected: selected.has(player.id),
  }));
  return DEPTH_UNITS.map(unit => {
    const candidates: DepthCandidate[] = [];
    for (const profile of profiles) {
      const best = profile.positions.filter(p => unit.positions.includes(p.position))
        .reduce<DepthPosition | null>((a, b) => !a || b.proficiency > a.proficiency ? b : a, null);
      if (best && best.proficiency >= 65) candidates.push({ ...profile, ...best });
    }
    candidates.sort((a, b) => Number(b.available) - Number(a.available)
      || Number(b.selected) - Number(a.selected)
      || b.proficiency - a.proficiency || b.player.overall - a.player.overall
      || a.player.name.localeCompare(b.player.name));
    const available = candidates.filter(p => p.available);
    const senior = available.filter(p => p.player.squadLevel === "First team" || (!p.player.squadLevel && p.player.age >= 21));
    const status = senior.length === 0 ? "Critical" : senior.length === 1 ? "Thin" : "Covered";
    return { name: unit.name, candidates, available: available.length, senior: senior.length, status,
      expiring: candidates.filter(p => p.player.contractYears <= 1).length,
      unavailable: candidates.length - available.length,
      selected: candidates.filter(p => p.selected).length };
  });
}
