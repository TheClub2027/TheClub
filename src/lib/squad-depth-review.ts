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
  player: Player; position: DetailedPosition; proficiency: number; selected: boolean; available: boolean;
};
const SHAPES: Record<string, DetailedPosition[]> = {
  "4-4-2": ["GK","DL","DC","DC","DR","LW","CM","CM","RW","ST","ST"],
  "4-3-3": ["GK","DL","DC","DC","DR","CM","CDM","CM","LW","ST","RW"],
  "4-2-3-1": ["GK","DL","DC","DC","DR","CDM","CDM","LW","CAM","RW","ST"],
  "3-5-2": ["GK","DC","DC","DC","LW","CM","CDM","CM","RW","ST","ST"],
  "4-1-4-1": ["GK","DL","DC","DC","DR","CDM","LW","CM","CM","RW","ST"],
  "3-4-3": ["GK","DC","DC","DC","LW","CM","CM","RW","LW","ST","RW"],
  "5-3-2": ["GK","DL","DC","DC","DC","DR","CM","CDM","CM","ST","ST"],
  "4-5-1": ["GK","DL","DC","DC","DR","LW","CM","CDM","CM","RW","ST"],
};
// In a back three or five the wide midfielders also provide defensive width.
// Each player can occupy only one slot across both the starting and cover lines.
function assignSlots(profiles: { player: Player; positions: readonly DepthPosition[]; available: boolean; selected: boolean }[], shape: readonly DetailedPosition[]) {
  const slots = [...shape, ...shape];
  const options = slots.map((position, slot) => profiles.filter(p => p.available && (p.player.squadLevel === "First team" || (!p.player.squadLevel && p.player.age >= 21)))
    .map(p => {
      const exact = p.positions.find(f => f.position === position);
      const group = DEPTH_UNITS.find(u => u.positions.includes(position));
      const related = group ? p.positions.filter(f => group.positions.includes(f.position)).sort((a,b)=>b.proficiency-a.proficiency)[0] : undefined;
      const fit = exact ?? related;
      return fit && fit.proficiency >= 65 ? { id:p.player.id, fit:fit.proficiency, selected:p.selected, overall:p.player.overall } : null;
    }).filter((p): p is NonNullable<typeof p> => Boolean(p))
    .sort((a,b) => Number(slot < shape.length && b.selected) - Number(slot < shape.length && a.selected) || b.fit-a.fit || b.overall-a.overall || a.id.localeCompare(b.id)));
  const occupied = new Map<string, number>();
  function place(slot: number, seen: Set<string>): boolean {
    for (const option of options[slot]) {
      if (seen.has(option.id)) continue;
      seen.add(option.id);
      const previous = occupied.get(option.id);
      if (previous === undefined || place(previous, seen)) { occupied.set(option.id, slot); return true; }
    }
    return false;
  }
  for (let slot = 0; slot < slots.length; slot++) place(slot, new Set());
  return [...occupied.entries()].map(([id, slot]) => ({ id, position:slots[slot], cover:slot >= shape.length }));
}
export function reviewSquadDepth(
  players: readonly Player[], lineup: readonly string[],
  positionsFor: (player: Player) => readonly DepthPosition[],
  unavailable: (player: Player) => boolean, formation = "4-3-3",
) {
  const selected = new Set(lineup);
  const profiles = players.filter(p => !p.retired && p.age >= 16).map(player => ({
    player, positions: positionsFor(player), available: !unavailable(player), selected: selected.has(player.id),
  }));
  const shape = SHAPES[formation] ?? SHAPES["4-3-3"];
  const assignments = assignSlots(profiles, shape);
  return DEPTH_UNITS.map(unit => {
    const candidates: DepthCandidate[] = [];
    for (const profile of profiles) {
      const best = profile.positions.filter(p => unit.positions.includes(p.position))
        .reduce<DepthPosition | null>((a, b) => !a || b.proficiency > a.proficiency ? b : a, null);
      if (best && best.proficiency >= 65) candidates.push({ ...profile, ...best });
    }
    candidates.sort((a, b) => Number(b.available) - Number(a.available)
      || Number(b.selected) - Number(a.selected) || b.proficiency - a.proficiency
      || b.player.overall - a.player.overall || a.player.name.localeCompare(b.player.name));
    const available = candidates.filter(p => p.available);
    const senior = available.filter(p => p.player.squadLevel === "First team" || (!p.player.squadLevel && p.player.age >= 21));
    const required = shape.filter(p => unit.positions.includes(p)).length;
    const allocated = assignments.filter(a => unit.positions.includes(a.position));
    const startingCover = allocated.filter(a => !a.cover).length;
    const reserveCover = allocated.filter(a => a.cover).length;
    const status = !required ? "Optional" : startingCover < required ? "Critical" : reserveCover < required ? "Thin" : "Covered";
    return { name: unit.name, candidates, available: available.length, senior: senior.length, status,
      required, startingCover, reserveCover, expiring: candidates.filter(p => p.player.contractYears <= 1).length,
      unavailable: candidates.length - available.length, selected: candidates.filter(p => p.selected).length };
  });
}
