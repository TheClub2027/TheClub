type Point = { x: number; y: number };

/** Receivers remain onside at release unless they time a deliberate run early. */
export function getOnsideReceiverReleaseX(input: {
  receiverX: number; ballX: number; opponentXs: number[]; direction: 1 | -1; runBehind: boolean; earlyRun?: boolean;
}) {
  if (input.runBehind && input.earlyRun) return input.receiverX;
  const towardGoal = (x: number) => input.direction > 0 ? x : 100 - x;
  const receiver = towardGoal(input.receiverX);
  const ball = towardGoal(input.ballX);
  const defenders = input.opponentXs.map(towardGoal).sort((first, second) => second - first);
  const secondLastDefender = defenders[1] ?? 0;
  const offsideLine = Math.max(ball, secondLastDefender);
  if (receiver <= 50 && !input.runBehind) return input.receiverX;
  if (!input.runBehind && receiver <= offsideLine) return input.receiverX;
  const safeRelease = Math.min(receiver, Math.max(0, offsideLine - 1.5));
  return input.direction > 0 ? safeRelease : 100 - safeRelease;
}

/** The receiver's position at release is separate from the intended landing
 * point. A run after the kick cannot make an onside player offside. */
export function getPassGeometry(input: {
  source: Point; receiver: Point; direction: 1 | -1; runBehind: boolean;
  pace: number; direct: boolean; movingForward: boolean; runStartAdvance?: number; finishRun?: boolean;
}) {
  const distance = Math.hypot((input.receiver.x - input.source.x) * 1.05, (input.receiver.y - input.source.y) * 1.0625);
  const pace = Math.max(0, Math.min(100, input.pace));
  const lead = input.finishRun ? Math.min(17, 8 + distance * .18 + pace * .035)
    : input.runBehind ? Math.min(10, 3 + distance * .12 + pace * .025)
    : input.movingForward ? Math.min(input.direct ? 4 : 2, distance * .12) : 0;
  // A runner can already be moving when the ball is struck. Keep this
  // position separate from the distance covered after the pass.
  const advance = input.runBehind ? Math.max(0, Math.min(5, input.runStartAdvance ?? 0)) : 0;
  const releaseX = Math.max(1, Math.min(99, input.receiver.x + input.direction * advance));
  return {
    releaseX,
    targetX: input.finishRun
      ? input.direction > 0 ? Math.min(93, Math.max(2, releaseX + lead)) : Math.max(7, Math.min(98, releaseX - lead))
      : Math.max(2, Math.min(98, releaseX + input.direction * lead)),
    targetY: Math.max(2, Math.min(62, input.finishRun ? 32 + (input.receiver.y - 32) * .55 : input.receiver.y)),
  };
}

/** Direct reception from these restarts cannot be penalised for offside. */
export function isOffsideExemptRestart(type?: string) {
  return type === "throw-in" || type === "corner" || type === "goal-kick";
}
