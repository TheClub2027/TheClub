export type CrownPerformance = {
  appearances: number; goals: number; assists: number; cleanSheets: number; position: string;
};

/** Use the same recorded season evidence for playable and background leagues.
 * Position weights make defensive contributions competitive with scoring.
 * A small tier adjustment reflects the level of competition. */
export function worldCrownPerformance(p: CrownPerformance, tier: number) {
  const games = Math.max(1, p.appearances);
  const impact = p.position === "GK" ? p.cleanSheets * .9 + p.assists * .5 + p.goals
    : p.position === "DEF" ? p.cleanSheets * .65 + p.goals * .8 + p.assists * .7
      : p.goals * .95 + p.assists * .65;
  const sustained = Math.min(10, p.appearances / 3);
  const contribution = 30 * (1 - Math.exp(-Math.max(0, impact / games) * 1.7));
  const level = Math.max(0, Math.min(2, 3 - tier)) * 1.25;
  return Math.round(Math.max(35, Math.min(99, 56 + sustained + contribution + level)));
}
