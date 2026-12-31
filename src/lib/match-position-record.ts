import type { MatchEvent, Position } from "./game";

export function formationSlotPosition(formation: string, slot: number): Position | null {
  if (slot === 0) return "GK";
  const lanes = formation.split("-").map(Number).filter(n => Number.isInteger(n) && n > 0);
  let cursor = 1;
  for (let i = 0; i < lanes.length; i++) {
    if (slot >= cursor && slot < cursor + lanes[i]) return i === 0 ? "DEF" : i === lanes.length - 1 ? "FWD" : "MID";
    cursor += lanes[i];
  }
  return null;
}

/** Substitutes inherit the position of the player they replace. */
export function recordedMatchPositions(starters: readonly { id: string; position: Position }[], events: readonly MatchEvent[], clubId: string) {
  const onPitch = new Map(starters.map(p => [p.id, p.position]));
  const recorded = new Map(onPitch);
  for (const event of [...events].sort((a,b) => a.minute - b.minute)) {
    if (event.clubId !== clubId || event.type !== "substitution" || !event.playerId || !event.playerOffId) continue;
    const position = onPitch.get(event.playerOffId);
    if (!position) continue;
    onPitch.delete(event.playerOffId);
    onPitch.set(event.playerId, position);
    recorded.set(event.playerId, position);
  }
  return recorded;
}
