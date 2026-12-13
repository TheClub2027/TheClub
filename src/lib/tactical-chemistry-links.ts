import type { DetailedPosition, Position } from "./game";

export type ChemistryPitchSlot = {
  playerId: string;
  position: Position;
  detailedPosition?: DetailedPosition;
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
 * fullbacks connect to their centre-back, central midfield cover and winger.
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
  const fullbacks = slots.filter((slot) => slot.detailedPosition === "DL" || slot.detailedPosition === "DR");
  if (goalkeeper) {
    defenders.forEach((defender) => connect(goalkeeper, defender));
    fullbacks.forEach((fullback) => connect(goalkeeper, fullback));
  }

  // Connect players across each adjacent formation line to their nearest
  // lane partner. A single lane link keeps the chemistry pitch readable while
  // still adapting to narrow and wide formations alike.
  for (let index = 0; index < lineIndexes.length - 1; index += 1) {
    const line = [...(byLine.get(lineIndexes[index]) ?? [])];
    const nextLine = [...(byLine.get(lineIndexes[index + 1]) ?? [])];
    for (const slot of line) closestInLane(slot, nextLine, 1).forEach((neighbor) => connect(slot, neighbor));
    for (const slot of nextLine) closestInLane(slot, line, 1).forEach((neighbor) => connect(slot, neighbor));
  }

  const midfielders = slots.filter((slot) => slot.position === "MID");
  // Formation slot and pitch side define a fullback's live links. This also
  // covers old saves where natural-position data is missing or a left back is
  // selected on the right side of the defence.
  const defensiveFullbacks = defenders.filter((slot, index) => slot.detailedPosition === "DL" || slot.detailedPosition === "DR"
    || (defenders.length >= 4 && (index === 0 || index === defenders.length - 1)));
  const defenderXValues = defenders.map((slot) => slot.x);
  const defenderMidpoint = defenderXValues.length ? (Math.min(...defenderXValues) + Math.max(...defenderXValues)) / 2 : 0;
  const pitchXValues = slots.map((slot) => slot.x);
  const pitchMidpoint = pitchXValues.length ? (Math.min(...pitchXValues) + Math.max(...pitchXValues)) / 2 : 0;
  const backlineFullbacks = [...new Map([...fullbacks, ...defensiveFullbacks].map((slot) => [slot.playerId, slot])).values()];
  const widePlayers = slots.filter((slot) => slot.detailedPosition === "LW" || slot.detailedPosition === "RW");
  for (const fullback of backlineFullbacks) {
    const rightSide = fullback.x >= defenderMidpoint;
    const centreBacks = defenders.filter((slot) => slot.playerId !== fullback.playerId
      && (slot.detailedPosition === "DC" || !slot.detailedPosition || !backlineFullbacks.some((back) => back.playerId === slot.playerId)));
    closestInLane(fullback, centreBacks.length ? centreBacks : defenders.filter((slot) => slot.playerId !== fullback.playerId), 1).forEach((slot) => connect(fullback, slot));

    const centralCover = midfielders.filter((slot) => slot.detailedPosition === "CM" || slot.detailedPosition === "CDM" || !slot.detailedPosition);
    closestInLane(fullback, centralCover.length ? centralCover : midfielders, Math.min(2, (centralCover.length || midfielders.length))).forEach((slot) => connect(fullback, slot));

    const preferredWing = rightSide ? "RW" : "LW";
    const sameSideWingers = widePlayers.filter((slot) => slot.playerId !== fullback.playerId && slot.detailedPosition === preferredWing);
    const wideAttackers = slots.filter((slot) => slot.playerId !== fullback.playerId
      && (slot.detailedPosition === preferredWing || (slot.position === "FWD" && (rightSide ? slot.x >= pitchMidpoint : slot.x < pitchMidpoint))));
    const widePartner = sameSideWingers.length ? sameSideWingers : wideAttackers;
    closestInLane(fullback, widePartner, 1).forEach((slot) => connect(fullback, slot));
  }

  return pairs;
}

/** Shared match minutes make experienced partnerships visually stronger. */
export function chemistryPitchLineWidth(sharedMinutes: number) {
  return 1.8 + Math.min(4.8, Math.sqrt(Math.max(0, sharedMinutes) / 7_500) * 4.8);
}

