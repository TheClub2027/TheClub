import { GROUND_SIDES, type NewGroundLayout } from "./new-stadium-layout";
import type { StandTiers } from "./game";
import type { StandSide } from "./stadium-designs";
import { getMainStadiumStand } from "./stadium-main-stand";

/** Only an existing stand can carry the club's entrance sign. */
export function getNewGroundMainStand(layout: NewGroundLayout, tiers: StandTiers): StandSide | null {
  const placed = GROUND_SIDES.filter(side => layout.stands[side]);
  if (!placed.length) return null;
  const ranked = Object.fromEntries(GROUND_SIDES.map(side => [side, layout.stands[side] ? tiers[side] : 0])) as StandTiers;
  return getMainStadiumStand(ranked, 0);
}
