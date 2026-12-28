import type { Roof, StandTiers } from "./game";
import { getStandDesign, type StandDesigns, type StandRoofs, type StandSide } from "./stadium-designs";
import { getMainStadiumStand } from "./stadium-main-stand";
import { stadiumCharacterSeed } from "./stadium-character";

/** Initial construction specification. Saved roof selections always take precedence. */
export function generateStandRoofs(id: string, designs: StandDesigns, tiers: StandTiers, mainRoof: Roof): StandRoofs {
  const main = getMainStadiumStand(tiers);
  const options: Record<ReturnType<typeof getStandDesign>["profile"], Roof[]> = {
    terrace: ["Open sky", "Flat canopy"], "open-bank": ["Open sky"],
    standing: ["Cantilever", "Lattice roof"], "giant-end": ["Cantilever", "Lattice roof"],
    cantilever: ["Cantilever", "Flat canopy"], glass: ["Glazed shell", "Wave canopy"],
    bowl: ["Continuous bowl", "Cantilever"], corner: ["Continuous bowl", "Wave canopy"],
    truss: ["Lattice roof", "Cantilever"], hospitality: ["Glazed shell", "Cantilever"],
    crescent: ["Continuous bowl", "Wave canopy"], heritage: ["Flat canopy", "Cantilever"],
    retractable: ["Retractable roof", "Glazed shell"], asymmetric: ["Wave canopy", "Glazed shell"],
    "brick-pavilion": ["Flat canopy", "Cantilever"], modular: ["Lattice roof", "Flat canopy"],
    "split-level": ["Continuous bowl", "Cantilever"], ribbon: ["Cantilever", "Wave canopy"],
    "terraced-amphitheatre": ["Continuous bowl", "Open sky"], "metal-shroud": ["Cantilever", "Glazed shell"],
    "cable-ring": ["Continuous bowl", "Cantilever"], "sweeping-canopy": ["Wave canopy", "Continuous bowl"],
    "urban-grandstand": ["Cantilever", "Lattice roof"], "twin-span": ["Lattice roof"],
  };
  return Object.fromEntries((["north", "east", "south", "west"] as StandSide[]).map(side => {
    if (side === main) return [side, mainRoof];
    const choices = options[getStandDesign(designs[side]).profile];
    return [side, choices[stadiumCharacterSeed(id + ":roof:" + side) % choices.length]];
  })) as StandRoofs;
}
