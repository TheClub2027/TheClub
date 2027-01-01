type KitPair = readonly [string, string];

function rgb(hex: string): number[] {
  const value = hex.replace("#", "");
  return /^[\da-f]{6}$/i.test(value) ? [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16)) : [100, 100, 100];
}

/** A perceptual approximation that also separates light and dark kits. */
export function kitColourDistance(a: string, b: string) {
  const [r, g, blue] = rgb(a), [rr, gg, bb] = rgb(b);
  return Math.sqrt(.30 * (r - rr) ** 2 + .59 * (g - gg) ** 2 + .11 * (blue - bb) ** 2);
}

export function getMatchKitColours(home: KitPair, away: KitPair) {
  const homeOutfield = home[0];
  const candidates = [away[0], away[1], "#f5f1df", "#192b42", "#e6b640", "#7d3c98"];
  // Prefer the away primary when it is sufficiently distinct.
  const awayOutfield = kitColourDistance(homeOutfield, away[0]) >= 85 ? away[0]
    : candidates.reduce((best, colour) => kitColourDistance(homeOutfield, colour) > kitColourDistance(homeOutfield, best) ? colour : best);
  const keeperCandidates = ["#f1c441", "#ee7942", "#7edc83", "#a977e0", "#f5f1df", "#263d59"];
  const keeper = (own: string, other: string, excluded?: string) => keeperCandidates
    .filter(c => c !== excluded)
    .reduce((best, c) => Math.min(kitColourDistance(c, own), kitColourDistance(c, other), excluded ? kitColourDistance(c, excluded) : Infinity)
      > Math.min(kitColourDistance(best, own), kitColourDistance(best, other), excluded ? kitColourDistance(best, excluded) : Infinity) ? c : best);
  const homeKeeper = keeper(homeOutfield, awayOutfield);
  return { home: { outfield: homeOutfield, keeper: homeKeeper }, away: { outfield: awayOutfield, keeper: keeper(homeOutfield, awayOutfield, homeKeeper) } };
}
