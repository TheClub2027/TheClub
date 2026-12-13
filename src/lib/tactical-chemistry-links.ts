import type { Position } from "./game";

export type ChemistryPitchSlot = {
  playerId: string;
  position: Position;
  lineIndex: number;
  x: number;
  y: number;
};

function pairKey(first: string, second: string) {
  return [first, second].sort().join("\u0000");
}

/**
 * Return the player pairs that should be drawn on the team-chemistry pitch.
 * Links follow the formation: players in a line connect to their neighbour,
 * adjacent lines connect by lane, keepers connect to every defender, and
 * fullbacks connect to the winger in their lane.
 */
export function getChemistryPitchPairKeys(slots: ChemistryPitchSlot[]) {
  const pairs = new Set<string>();
  const connect = (first: ChemistryPitchSlot, second: ChemistryPitchSlot) => {
    if (first.playerId !== second.playerId) pairs.add(pairKey(first.playerId, second.playerId));
  };
  const laneDistance = (first: ChemistryPitchSlot, second: ChemistryPitchSlot) =>
    Math.abs(first.x - second.x) * 1.15 + Math.abs(first.y - second.y) * 0.16;
  const closestInLane = (slot: ChemistryPitchSlot, candidates: ChemistryPitchSlot[], count = 1) =>
    [...candidates]
      .filter((candidate) => candidate.playerId !== slot.playerId)
      .sort((first, second) => laneDistance(slot, first) - laneDistance(slot, second))
      .slice(0, count);

  const byLine = new Map<number, ChemistryPitchSlot[]>();
  for (const slot of slots) byLine.set(slot.lineIndex, [...(byLine.get(slot.lineIndex) ?? []), slot]);
  const lineIndexes = [...byLine.keys()].sort((first, second) => first - second);

  for (const lineIndex of lineIndexes) {
    const line = [...(byLine.get(lineIndex) ?? [])].sort((first, second) => first.x - second.x);
    line.slice(1).forEach((slot, index) => connect(line[index], slot));
  }

  const defenders = slots.filter((slot) => slot.position === "DEF").sort((first, second) => first.x - second.x);
  const goalkeeper = slots.find((slot) => slot.position === "GK");
  if (goalkeeper) defenders.forEach((defender) => connect(goalkeeper, defender));

  // Connect players across each adjacent formation line to their nearest two
  // lane partners. This adapts to narrow and wide formations alike.
  for (let index = 0; index < lineIndexes.length - 1; index += 1) {
    const line = [...(byLine.get(lineIndexes[index]) ?? [])];
    const nextLine = [...(byLine.get(lineIndexes[index + 1]) ?? [])];
    for (const slot of line) closestInLane(slot, nextLine, Math.min(2, nextLine.length)).forEach((neighbor) => connect(slot, neighbor));
    for (const slot of nextLine) closestInLane(slot, line, Math.min(2, line.length)).forEach((neighbor) => connect(slot, neighbor));
  }

  const forwards = slots.filter((slot) => slot.position === "FWD").sort((first, second) => first.x - second.x);
  if (defenders.length >= 4 && forwards.length >= 2) {
    for (const fullback of [defenders[0], defenders.at(-1)!]) {
      closestInLane(fullback, forwards, 1).forEach((forward) => connect(fullback, forward));
    }
  }

  return pairs;
}

/** Shared match minutes make experienced partnerships visually stronger. */
export function chemistryPitchLineWidth(sharedMinutes: number) {
  return 1.8 + Math.min(4.8, Math.sqrt(Math.max(0, sharedMinutes) / 10_000) * 4.8);
}
