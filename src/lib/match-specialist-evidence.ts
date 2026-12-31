import type { MatchEvent } from "./game";

export type SpecialistEvidence = {
  oneOnOne?: boolean;
  postShotXg?: number;
  longPass?: boolean;
  throughBall?: boolean;
  cross?: boolean;
  overlap?: boolean;
  dribbleWon?: boolean;
  holdUp?: boolean;
  recovery?: boolean;
  sweep?: boolean;
  error?: boolean;
  goalError?: boolean;
  aerial?: { playerId: string; won: boolean }[];
  block?: { playerId: string };
  clearance?: boolean;
  claim?: boolean;
};

/** Find the immediate attacking consequence of a misplaced pass. A later shot
 * after the original side regains the ball is a separate possession. */
export function chanceAfterPassingError(events: readonly MatchEvent[], index: number, opponentId: string, direction: number) {
  const pass = events[index];
  if (!pass || pass.type !== "pass" || !["intercepted", "loose"].includes(pass.passOutcome ?? "") ||
    pass.passStartX === undefined || (direction > 0 ? pass.passStartX >= 28 : pass.passStartX <= 72)) return undefined;
  for (let i = index + 1; i < events.length; i++) {
    const event = events[i];
    if (event.minute > pass.minute + 2) break;
    if (event.clubId === pass.clubId && ["pass", "carry", "shot"].includes(event.type)) break;
    if (event.clubId === opponentId && event.type === "shot") return event;
  }
  return undefined;
}

/** Approximate shot placement quality using the recorded goal-mouth location.
 * This is a model estimate, independent of the eventual save or goal. */
export function estimatePostShotXg(xg: number, goalY: number) {
  const placement = Math.min(1, Math.abs(goalY - 50) / 6);
  return Math.max(.01, Math.min(.95, xg * (.75 + placement * 1.1)));
}

/** Goal-mouth coordinates use the same 0–100 pitch width as recorded events.
 * On-target shots must land between the posts, including saved attempts. */
export function goalMouthTargetY(draw: number) {
  const bounded = Math.max(0, Math.min(1, Number.isFinite(draw) ? draw : .5));
  return 50 + (bounded * 2 - 1) * (100 * 7.32 / 68 / 2);
}

export function specialistPassEvidence(startX: number, startY: number, endX: number, endY: number, direction: number): SpecialistEvidence {
  const forward = (endX - startX) * direction;
  const distance = Math.hypot((endX - startX) * 1.05, (endY - startY) * .64);
  return {
    longPass: distance >= 30,
    cross: (startY <= 15 || startY >= 85) && (direction > 0 ? endX >= 82 : endX <= 18) && endY >= 20 && endY <= 80,
    throughBall: forward >= 12 && distance >= 16 && endY > 15 && endY < 85,
  };
}

export function specialistMovementEvidence(input: {
  startX: number; startY: number; endX: number; endY: number; direction: number;
  position: string; contested: boolean; won: boolean; type: "carry" | "pass";
}): SpecialistEvidence {
  const { startX, startY, endX, endY, direction, position, contested, won, type } = input;
  const forward = (endX - startX) * direction;
  const wide = startY < 20 || startY > 80;
  return {
    ...(type === "carry" && contested ? { dribbleWon: !won } : {}),
    ...(type === "carry" && position === "DEF" && wide && forward >= 10 && Math.abs(endY - startY) < 18 ? { overlap: true } : {}),
    ...(type === "carry" && position === "FWD" && contested && won === false && forward < 5 ? { holdUp: true } : {}),
  };
}

export function specialistTotals(events: readonly MatchEvent[], playerId: string) {
  const own = events.filter(e => e.playerId === playerId);
  const passes = own.filter(e => e.type === "pass" && e.passOutcome);
  const count = (key: keyof SpecialistEvidence) => own.filter(e => Boolean(e.specialist?.[key])).length;
  const passRatio = (key: "longPass" | "cross" | "throughBall") => {
    const relevant = passes.filter(e => e.specialist?.[key]);
    return relevant.length ? relevant.filter(e => e.passOutcome === "completed").length + " / " + relevant.length : null;
  };
  const keeperShots = events.filter(e => e.type === "shot" && e.goalkeeperId === playerId && e.shotOutcome !== "blocked");
  const onTarget = keeperShots.filter(e => ["goal", "saved", "rebound"].includes(e.shotOutcome ?? ""));
  const contests = events.flatMap(e => (e.specialist?.aerial ?? []).filter(a => a.playerId === playerId));
  const blocks = events.filter(e => e.specialist?.block?.playerId === playerId).length;
  return { count, passRatio, keeperShots, onTarget, contests, blocks };
}
