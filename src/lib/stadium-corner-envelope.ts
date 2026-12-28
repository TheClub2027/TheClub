import type { StandFacade, StandProfile } from "./stadium-designs";

/** The corner link follows its adjoining stands; a designed corner can override it. */
export function getCornerEnvelope(options: {
  matched: boolean; profile: StandProfile; first: StandFacade; second: StandFacade; progress: number;
}) {
  const { matched, profile, first, second, progress } = options;
  const facade: StandFacade = matched ? (progress < .5 ? first : second)
    : profile === "heritage" || profile === "brick-pavilion" ? "Brick & stone"
      : profile === "glass" || profile === "hospitality" || profile === "asymmetric" ? "Curtain glass"
        : progress < .5 ? first : second;
  const specs: Record<StandFacade, { wall: string; frame: string; windowWidth: number; windowHeight: number; open: boolean }> = {
    "Brick & stone": { wall: "#95674e", frame: "#c3a582", windowWidth: .49, windowHeight: .65, open: false },
    "Curtain glass": { wall: "#52727a", frame: "#9bb0ae", windowWidth: .91, windowHeight: .88, open: false },
    "Ribbed metal": { wall: "#596a70", frame: "#899797", windowWidth: .75, windowHeight: .72, open: false },
    "Exposed concrete": { wall: "#827c70", frame: "#a7a18e", windowWidth: .62, windowHeight: .63, open: false },
    "Open terrace": { wall: "#77786c", frame: "#a19e8e", windowWidth: 0, windowHeight: 0, open: true },
  };
  return { facade, ...specs[facade] };
}
