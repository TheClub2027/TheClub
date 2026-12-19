import type { DetailedPosition } from "./game";

export const DETAILED_POSITION_ORDER: readonly DetailedPosition[] = [
  "GK", "SGK", "DL", "DC", "WCB", "DR", "CDM", "CM", "CAM", "CAP", "LW", "LF", "RW", "RF", "ST", "DST", "Po", "F9",
];

const positionRank = new Map(DETAILED_POSITION_ORDER.map((position, index) => [position, index]));

export function compareDetailedPositionOrder(first: DetailedPosition, second: DetailedPosition, direction: "asc" | "desc" = "asc") {
  const ordered = (positionRank.get(first) ?? DETAILED_POSITION_ORDER.length) - (positionRank.get(second) ?? DETAILED_POSITION_ORDER.length);
  return direction === "asc" ? ordered : -ordered;
}
