import type { StandSide } from "./stadium-designs";
import type { StandTiers } from "./game";

/** Prefer the south long stand when capacity is tied, for a consistent main frontage. */
export function getMainStadiumStand(tiers?: StandTiers, fallback = 1): StandSide {
  const order: StandSide[] = ["south", "north", "east", "west"];
  return order.reduce((best, side) => (tiers?.[side] ?? fallback) > (tiers?.[best] ?? fallback) ? side : best, order[0]);
}
