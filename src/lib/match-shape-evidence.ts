export type ShapeEvidence = { clubId: string; phase: "In possession" | "Out of possession"; width: number; length: number; lineHeight: number | null; players: number };
export type ShapePoint = { x: number; y: number; position: "GK" | "DEF" | "MID" | "FWD" };

/** Measure the formation coordinates actually used by the match simulation. */
export function measureMatchShape(clubId: string, phase: ShapeEvidence["phase"], points: readonly ShapePoint[], attacksRight: boolean): ShapeEvidence | null {
  const outfield = points.filter(p => p.position !== "GK" && Number.isFinite(p.x) && Number.isFinite(p.y));
  if (outfield.length < 2) return null;
  const xs = outfield.map(p => (attacksRight ? p.x : 100 - p.x) * 1.05);
  const zs = outfield.map(p => p.y * 1.0625);
  const defenders = outfield.filter(p => p.position === "DEF").map(p => (attacksRight ? p.x : 100 - p.x) * 1.05);
  const round = (n: number) => Math.round(n * 10) / 10;
  return { clubId, phase, players: outfield.length, width: round(Math.max(...zs) - Math.min(...zs)), length: round(Math.max(...xs) - Math.min(...xs)),
    lineHeight: defenders.length ? round(defenders.reduce((a,b) => a+b, 0) / defenders.length) : null };
}
