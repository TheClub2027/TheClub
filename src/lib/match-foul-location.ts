type MatchPoint = { x: number; y: number };

/** Place a foul at the current ball-side duel with only a short movement lead. */
export function getAnticipatedMatchFoulBall(
  ball: MatchPoint,
  attackDirection: 1 | -1,
  progressChoice: number,
  laneChoice: number,
): MatchPoint {
  const progress = Math.max(0, Math.min(0.999999, Number.isFinite(progressChoice) ? progressChoice : 0));
  const lane = Math.max(0, Math.min(0.999999, Number.isFinite(laneChoice) ? laneChoice : 0.5));
  return {
    x: Math.max(4, Math.min(96, ball.x + attackDirection * (0.5 + progress * 1.5))),
    y: Math.max(4, Math.min(60, ball.y + (lane - 0.5) * 12)),
  };
}

/** Formation slots are starting positions. Players close on the ball before
 * contact, so bound the recorded duel spot to the ball-side challenge. */
export function getMatchFoulDuelLocation(ball: MatchPoint, midpoint: MatchPoint): MatchPoint {
  const dx = midpoint.x - ball.x, dy = midpoint.y - ball.y;
  const distance = Math.hypot(dx * 1.05, dy * 1.0625);
  const scale = distance > 4 ? 4 / distance : 1;
  return { x: Math.max(2, Math.min(98, ball.x + dx * scale)), y: Math.max(2, Math.min(62, ball.y + dy * scale)) };
}

/** Only a small fraction of potential box challenges are penalised. */
export function isPlausibleMatchFoulContact(inPenaltyArea: boolean, penaltyRoll: number) {
  return !inPenaltyArea || penaltyRoll < 0.08;
}
