import type { DetailedPosition } from "./game";

export const DETAILED_POSITION_ORDER: readonly DetailedPosition[] = [
  "GK", "DL", "DC", "DR", "CDM", "CM", "CAM", "LW", "RW", "ST",
];

const positionRank = new Map(DETAILED_POSITION_ORDER.map((position, index) => [position, index]));

export function compareDetailedPositionOrder(first: DetailedPosition, second: DetailedPosition, direction: "asc" | "desc" = "asc") {
  const ordered = (positionRank.get(first) ?? DETAILED_POSITION_ORDER.length) - (positionRank.get(second) ?? DETAILED_POSITION_ORDER.length);
  return direction === "asc" ? ordered : -ordered;
}
