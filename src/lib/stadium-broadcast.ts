export type StadiumBroadcastFrameInput = {
  innerWidth: number;
  innerDepth: number;
  maxStandHeight: number;
  viewportAspect: number;
  verticalFovDegrees?: number;
  viewpoint?: "broadcast" | "stand";
};

export type StadiumBroadcastFrame = {
  targetY: number;
  distance: number;
  position: [number, number, number];
  minDistance: number;
  maxDistance: number;
  viewAngleDegrees: number;
};

export type BroadcastPlayerMotion = {
  id: string;
  clubId: string;
  position: "GK" | "DEF" | "MID" | "FWD";
  attacksRight: boolean;
  baseX: number;
  baseZ: number;
  phase: number;
  style?: "Possession" | "High press" | "Counter attack";
  mentality?: "Attacking" | "Balanced" | "Cautious";
  pressingIntensity?: number;
  defensiveLine?: number;
  attackingWidth?: number;
  defensiveCompactness?: number;
  passingTempo?: number;
  tacticalPhasePlan?: TacticalPhasePlan;
  pressingRole?: "primary" | "cover" | "hold";
  markPlayerId?: string;
  forceFoot?: "Either" | "Left" | "Right";
  pressTargetIds?: string[];
  role?: string;
  formationRole?: string;
  instruction?: import("./game").PlayerTacticalInstruction;
};

export type BroadcastGroundPoint = { x: number; z: number };

/** Keep the referee in a diagonal support lane instead of sending them to the ball. */
export function getBroadcastRefereeTarget(input: {
  ball: BroadcastGroundPoint;
  movement: BroadcastGroundPoint;
  fallbackAttackDirection: -1 | 1;
  current: BroadcastGroundPoint;
  restart?: boolean;
}): BroadcastGroundPoint {
  const movementLength = Math.hypot(input.movement.x, input.movement.z);
  const direction = movementLength > 0.45
    ? { x: input.movement.x / movementLength, z: input.movement.z / movementLength }
    : { x: input.fallbackAttackDirection, z: 0 };
  const trailingDistance = input.restart ? 7.5 : 12.5;
  const lateralDistance = input.restart ? 6 : 10.5;
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const candidates = ([-1, 1] as const).map((side) => ({
    x: clamp(input.ball.x - direction.x * trailingDistance - direction.z * lateralDistance * side, -43, 43),
    z: clamp(input.ball.z - direction.z * trailingDistance + direction.x * lateralDistance * side, -23.5, 23.5),
  }));
  return candidates.sort((first, second) =>
    Math.hypot(first.x - input.current.x, first.z - input.current.z)
    - Math.hypot(second.x - input.current.x, second.z - input.current.z),
  )[0];
}

/** Move an official at a human running pace; elapsed frame time cannot create a snap. */
export function stepBroadcastOfficial(
  current: BroadcastGroundPoint,
  target: BroadcastGroundPoint,
  deltaSeconds: number,
  maximumSpeed = 4.8,
): BroadcastGroundPoint {
  const dx = target.x - current.x;
  const dz = target.z - current.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.0001) return { ...target };
  const travel = Math.min(distance, Math.max(0, maximumSpeed) * Math.max(0, deltaSeconds));
  return { x: current.x + dx / distance * travel, z: current.z + dz / distance * travel };
}

export type BroadcastActionMotion = {
  id?: string;
  clubId: string;
  playerId: string;
  targetPlayerId?: string;
  goalkeeperId?: string;
  shotOutcome?: "goal" | "saved" | "rebound" | "deflected" | "missed" | "blocked";
  isPenalty?: boolean;
  reboundPlayerId?: string;
  reboundX?: number;
  reboundY?: number;
  type: "kickoff" | "pass" | "carry" | "shot" | "corner" | "throw-in" | "free-kick" | "goal-kick";
  x: number;
  y: number;
  targetX: number;
  targetY: number;
};

export type BroadcastPlayerPoseInput = {
  elapsed: number;
  phase: number;
  speed: number;
  isCarrier?: boolean;
  isTaker?: boolean;
  isReceiver?: boolean;
  actionType?: BroadcastActionMotion["type"];
  actionProgress?: number;
};

/** Matchday crowd response to the active highlight; ordinary circulation stays calm. */
export function getBroadcastCrowdReaction(
  actionType: BroadcastActionMotion["type"] | undefined,
  shotOutcome: BroadcastActionMotion["shotOutcome"] | undefined,
  progress: number,
) {
  const boundedProgress = Math.min(1, Math.max(0, progress));
  const ramp = (value: number, start: number, end: number) => {
    const amount = Math.min(1, Math.max(0, (value - start) / (end - start)));
    return amount * amount * (3 - 2 * amount);
  };
  if (actionType === "shot" && shotOutcome === "goal") return 0.52 * ramp(boundedProgress, 0.78, 0.96);
  if (actionType === "shot") return 0.2 * ramp(boundedProgress, 0.72, 0.94);
  if (actionType === "corner" || actionType === "free-kick") return 0.11 * (0.65 + Math.sin(boundedProgress * Math.PI) * 0.35);
  if (actionType === "throw-in") return 0.035;
  return 0;
}

export type BroadcastPlayerPose = {
  leftArmSwing: number;
  rightArmSwing: number;
  leftLegSwing: number;
  rightLegSwing: number;
  leftKneeFlex: number;
  rightKneeFlex: number;
  torsoLean: number;
  lateralLean: number;
  kickFollowThrough: number;
  throwInReach: number;
  receivingBrace: number;
};

/** Convert movement and ball-action timing into grounded, coordinated body poses. */
export function getBroadcastPlayerPose(input: BroadcastPlayerPoseInput): BroadcastPlayerPose {
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const speed = Math.max(0, input.speed);
  const runBlend = clamp(speed / 4.8, 0, 1);
  const cadence = input.elapsed * (7 + Math.min(speed, 7) * 0.7) + input.phase;
  const stride = Math.sin(cadence) * runBlend * 0.44;
  const leftKneeFlex = Math.max(0, Math.sin(cadence + Math.PI * 0.72)) * runBlend * 0.58;
  const rightKneeFlex = Math.max(0, Math.sin(cadence - Math.PI * 0.28)) * runBlend * 0.58;
  const progress = clamp(input.actionProgress ?? 0, 0, 1);
  const contact = input.isTaker && input.actionType !== "throw-in" ? getBroadcastActionContact(progress) : 0;
  const throwInReach = input.isTaker && input.actionType === "throw-in" ? getBroadcastActionContact(progress) : 0;
  const receivingBrace = input.isReceiver && progress > 0.72 && progress < 0.98
    ? Math.sin(((progress - 0.72) / 0.26) * Math.PI) * 0.18
    : 0;

  return {
    leftArmSwing: stride * 0.78,
    rightArmSwing: -stride * 0.78,
    leftLegSwing: -stride,
    rightLegSwing: stride,
    leftKneeFlex: leftKneeFlex + receivingBrace,
    rightKneeFlex: rightKneeFlex + receivingBrace,
    torsoLean: runBlend * 0.09 + (input.isCarrier ? 0.045 : 0) + receivingBrace * 0.12,
    lateralLean: clamp(Math.cos(cadence) * runBlend * 0.025, -0.025, 0.025),
    kickFollowThrough: contact * (input.actionType === "shot" ? 1.05 : 0.64),
    throwInReach,
    receivingBrace,
  };
}

// Keep the visible player strike and ball release on the same beat. The ball
// stays at the taker's foot during the wind-up, then leaves after contact.
export const LIVE_ACTION_RELEASE_PROGRESS = 0.34;
const LIVE_ACTION_CONTACT_START = 0.18;
const LIVE_ACTION_CONTACT_END = 0.48;

export function getBroadcastActionContact(progress: number) {
  if (progress <= LIVE_ACTION_CONTACT_START || progress >= LIVE_ACTION_CONTACT_END) return 0;
  const amount = Math.min(1, Math.max(0, (progress - LIVE_ACTION_CONTACT_START) / (LIVE_ACTION_CONTACT_END - LIVE_ACTION_CONTACT_START)));
  const eased = amount * amount * (3 - 2 * amount);
  return Math.sin(Math.PI * eased);
}

/** Face the ball while defending; otherwise look along the player's run. */
export function getBroadcastFacingAngle(
  position: { x: number; z: number },
  velocity: { x: number; z: number },
  ball: { x: number; z: number },
  faceBall: boolean,
) {
  const speed = Math.hypot(velocity.x, velocity.z);
  const direction = faceBall || speed < 0.45
    ? { x: ball.x - position.x, z: ball.z - position.z }
    : velocity;
  if (Math.hypot(direction.x, direction.z) < 0.05) return null;
  return Math.atan2(direction.x, direction.z);
}

/** Move a player according to their role and the current ball action. */
export function getBroadcastPlayerMotion(
  player: BroadcastPlayerMotion,
  action: BroadcastActionMotion,
  actionProgress: number,
  settle = 0,
  transition: "attacking" | "defending" | null = null,
) {
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const smoothstep = (value: number, min: number, max: number) => {
    const amount = clamp((value - min) / Math.max(0.0001, max - min), 0, 1);
    return amount * amount * (3 - 2 * amount);
  };
  const worldPoint = (x: number, y: number) => ({
    x: (clamp(x, 0, 100) - 50) * 1.05,
    z: (clamp(y, 0, 64) - 32) * 1.0625,
  });
  const base = { x: player.baseX, z: player.baseZ };
  const source = worldPoint(action.x, action.y);
  const target = worldPoint(action.targetX, action.targetY);
  const progress = clamp(actionProgress, 0, 1);
  const recovery = clamp(settle, 0, 1);
  const direction = player.attacksRight ? 1 : -1;
  const hasBall = player.clubId === action.clubId;
  const isRestart = action.isPenalty === true || action.type === "corner" || action.type === "throw-in" || action.type === "free-kick" || action.type === "goal-kick";
  const attackDirection = hasBall ? direction : -direction;
  const width = clamp(player.attackingWidth ?? 50, 0, 100);
  const compactness = clamp(player.defensiveCompactness ?? 55, 0, 100) / 100;
  const pressIntensity = clamp(player.pressingIntensity ?? 55, 0, 100) / 100;
  const defensiveLine = clamp(player.defensiveLine ?? 50, 0, 100);
  const passingTempo = clamp(player.passingTempo ?? 50, 0, 100) / 100;
  const plan = player.tacticalPhasePlan;
  const onBall = plan?.onBall ?? "Patient build-up";
  const transitionPlan = plan?.transition ?? (player.style === "Counter attack" ? "Counter-attack" : "Regroup");
  const offBall = plan?.offBall ?? (player.style === "High press" ? "High press" : player.style === "Counter attack" ? "Low block" : "Mid block");
  const widthInstruction = onBall === "Overload the flanks" ? 0.15 : onBall === "Switch play early" ? 0.1 : 0;
  const widthScale = 0.72 + width * 0.0056 + widthInstruction;
  const role = (player.role ?? "").toLowerCase();
  const formationRole = (player.formationRole ?? "").toUpperCase();
  const wideSlot = formationRole === "DL" || formationRole === "DR" || formationRole === "LW" || formationRole === "RW";
  const wideRole = wideSlot || /wing|wide|full.?back|wing.?back|lateral/.test(role);
  const insideRole = /inside|inverted|roam/.test(role) || ["DC", "CDM", "CM", "CAM"].includes(formationRole);
  const slotRunScale = formationRole === "DL" || formationRole === "DR" ? 1.3
    : formationRole === "DC" ? 0.55
      : formationRole === "CDM" ? 0.72
        : formationRole === "CAM" || formationRole === "LW" || formationRole === "RW" ? 1.14
          : formationRole === "ST" ? 1.22 : 1;
  const styleRunScale = player.style === "Counter attack" ? 1.12 : player.style === "Possession" ? 0.9 : 1;
  const mentalityRunScale = player.mentality === "Attacking" ? 1.18 : player.mentality === "Cautious" ? 0.72 : 1;
  const onBallRunScale = onBall === "Patient build-up" ? 0.72
    : onBall === "Quick combinations" ? 1.08
      : onBall === "Direct play" ? 1.32
        : onBall === "Play through the press" ? 1.16
          : onBall === "Overload the flanks" ? 1.04 : 0.96;
  const transitionRunScale = transition === "attacking"
    ? transitionPlan === "Counter-press" ? 1.1
      : transitionPlan === "Counter-attack" ? 1.48
        : transitionPlan === "Regroup" ? 0.84
          : transitionPlan === "Hold shape" ? 0.68
            : transitionPlan === "Release quickly" ? 1.3
              : 0.62
    : 1;
  const laneExpansion = base.z * (widthScale - 1) * (wideRole ? 1 : insideRole ? 0.35 : player.position === "FWD" ? 0.72 : 0.42);
  const ball = {
    x: source.x + (target.x - source.x) * smoothstep(progress, 0.18, 1),
    z: source.z + (target.z - source.z) * smoothstep(progress, 0.18, 1),
  };
  const lateral = clamp((target.z - source.z) * 0.28, -4.5, 4.5);
  const phaseOffset = Math.sin(player.phase + progress * Math.PI * 1.5);
  let desired = base;

  if (action.type === "shot" && action.goalkeeperId === player.id && player.position === "GK" && !hasBall) {
    const shot = worldPoint(action.targetX, action.shotOutcome === "deflected" ? 32 : action.targetY);
    const ownGoalSide = player.attacksRight ? -1 : 1;
    const keeperPoint = {
      x: clamp(shot.x - ownGoalSide * 2.1, ownGoalSide < 0 ? -49 : 38, ownGoalSide < 0 ? -38 : 49),
      z: clamp(shot.z, -3.65, 3.65),
    };
    const saveRead = smoothstep(progress, 0.08, 0.8);
    return { x: base.x + (keeperPoint.x - base.x) * saveRead, z: base.z + (keeperPoint.z - base.z) * saveRead };
  }

  if (action.type === "shot" && action.shotOutcome === "rebound" && action.reboundPlayerId === player.id
    && action.reboundX !== undefined && action.reboundY !== undefined) {
    const looseBall = worldPoint(action.reboundX, action.reboundY);
    const reaction = smoothstep(progress, 0.04, 0.84);
    return { x: base.x + (looseBall.x - base.x) * reaction, z: base.z + (looseBall.z - base.z) * reaction };
  }

  if (action.isPenalty) {
    const setPosition = smoothstep(progress, 0.05, 0.76);
    const target = player.id === action.playerId
      ? source
      : { x: source.x - attackDirection * 6.2, z: clamp(base.z * 0.78, -18, 18) };
    return { x: base.x + (target.x - base.x) * setPosition, z: base.z + (target.z - base.z) * setPosition };
  }

  // Keep the opening shape legal until the ball is actually played. Applying
  // the usual pressing and support movement during the kick animation sent
  // both teams toward the centre spot before the receiver had the ball.
  if (action.type === "kickoff" && progress < LIVE_ACTION_RELEASE_PROGRESS) return base;

  if (isRestart) {
    if (player.position === "GK") {
      const ownGoalSide = player.attacksRight ? -1 : 1;
      const ownGoalBounds = ownGoalSide < 0 ? [-48.5, -38] as const : [38, 48.5] as const;
      desired = { x: clamp(base.x + (ball.x - base.x) * 0.06, ownGoalBounds[0], ownGoalBounds[1]), z: clamp(base.z + (ball.z - base.z) * 0.16, -5.4, 5.4) };
    } else if (!hasBall && action.type === "goal-kick" && player.pressingRole === "primary") {
      // The designated first presser closes the keeper; the rest of the block
      // hold their restart shape and screen short passing lanes.
      const closeDown = smoothstep(progress, 0.08, 0.82) * 0.58;
      desired = { x: base.x + (source.x - base.x) * closeDown, z: base.z + (source.z - base.z) * closeDown };
    } else if (hasBall && player.id === action.playerId) {
      // The taker sets the ball on the line, then follows through after delivery.
      const followThrough = smoothstep(progress, 0.8, 1) * 1.1;
      desired = { x: source.x + attackDirection * followThrough, z: source.z };
    } else if (hasBall && player.id === action.targetPlayerId) {
      // A nominated runner attacks the delivery point on corners, free kicks
      // and throws, just as the receiver does for an open-play pass.
      const arriving = smoothstep(progress, 0.08, 0.92);
      desired = {
        x: base.x + (target.x - base.x) * arriving,
        z: base.z + (target.z - base.z) * arriving,
      };
    } else {
      const lane = clamp(base.z * 0.26 + Math.sin(player.phase) * 2.2, -8.5, 8.5);
      const deliveryX = target.x;
      if (hasBall) {
        const depth = player.position === "FWD" ? 2 : player.position === "MID" ? 9 : 16;
        desired = { x: deliveryX - attackDirection * depth, z: clamp(target.z + lane, -25, 25) };
      } else {
        const depth = player.position === "DEF" ? 3 : player.position === "MID" ? 8 : 13;
        desired = { x: deliveryX + attackDirection * depth, z: clamp(target.z + lane * 0.82, -25, 25) };
      }
    }
  } else if (hasBall) {
    if (player.id === action.playerId) {
      const carrierProgress = action.type === "carry" ? smoothstep(progress, 0.18, 0.96) * 0.82 : smoothstep(progress, 0, 0.48) * 0.1;
      desired = {
        x: source.x + (target.x - source.x) * carrierProgress,
        z: source.z + (target.z - source.z) * carrierProgress,
      };
    } else if (player.id === action.targetPlayerId && (action.type === "pass" || action.type === "kickoff")) {
      const receiving = smoothstep(progress, 0.08, 0.9);
      desired = {
        // The pass target already accounts for the receiver's forward run.
        // Sending the player beyond it made the ball repeatedly arrive behind
        // or inside the runner, so meet the ball at its actual endpoint.
        x: base.x + (target.x - base.x) * receiving,
        z: base.z + (target.z - base.z) * receiving,
      };
    } else {
      const flankRun = onBall === "Overload the flanks" && wideRole ? 1.9 : 0;
      const earlySwitchRun = onBall === "Switch play early" && Math.sign(base.z) !== Math.sign(source.z) && wideRole ? 1.2 : 0;
      const directRun = onBall === "Direct play" && player.position === "FWD" ? 1.4 : 0;
      const forwardRun = ((player.position === "FWD" ? 3.2 : player.position === "MID" ? 1.7 : player.position === "DEF" ? 0.65 : 0.08) * slotRunScale * styleRunScale * onBallRunScale * transitionRunScale * (0.78 + passingTempo * 0.44)) + flankRun + earlySwitchRun + directRun;
      const lateralShift = onBall === "Quick combinations" ? (wideRole ? 0.38 : 0.23)
        : wideRole ? 0.32 : insideRole ? 0.1 : player.position === "FWD" ? 0.24 : player.position === "MID" ? 0.16 : player.position === "DEF" ? 0.08 : 0.02;
      // Possession teams offer short angles around the current ball position.
      // The shift is deliberately modest so players try to keep the ball while
      // retaining their lanes and original position responsibilities.
      const supportDistance = Math.hypot(ball.x - base.x, ball.z - base.z);
      const supportBase = onBall === "Patient build-up" ? 0.34
        : onBall === "Quick combinations" ? 0.24
          : onBall === "Play through the press" ? 0.17
            : onBall === "Overload the flanks" ? 0.18
              : onBall === "Switch play early" ? 0.12 : 0.045;
      const transitionSupport = transition === "attacking"
        ? transitionPlan === "Secure possession" ? 0.28
          : transitionPlan === "Counter-attack" || transitionPlan === "Release quickly" ? -0.08
            : transitionPlan === "Hold shape" ? 0.16
              : transitionPlan === "Regroup" ? 0.1 : 0.04
        : 0;
      const supportWeight = action.type !== "shot"
        ? clamp((32 - supportDistance) / 32, 0, 1) * clamp(supportBase + transitionSupport, 0, 0.4)
        : 0;
      const laneTarget = base.z + laneExpansion;
      desired = {
        x: base.x + direction * forwardRun * smoothstep(progress, 0.05, 0.8) + (ball.x - base.x) * supportWeight + lateral * lateralShift,
        z: laneTarget + clamp((ball.z - base.z) * (lateralShift + supportWeight), -4.2, 4.2) + phaseOffset * (player.position === "FWD" ? 1.1 : 0.65),
      };
    }
  } else if (!hasBall && action.type === "pass" && player.id === action.targetPlayerId) {
    // An intercepted pass has a named defending receiver. Have that player
    // step into the passing lane so the turnover is shown as a real recovery
    // before the next action begins, rather than a counter from an empty spot.
    const arriving = smoothstep(progress, 0.08, 0.92);
    desired = {
      x: source.x + (target.x - source.x) * arriving,
      z: source.z + (target.z - source.z) * arriving,
    };
  } else if (!hasBall && action.type === "carry" && player.id === action.targetPlayerId && player.clubId !== action.clubId) {
    // A successful tackle sequence names the defender who closes down the
    // carrier. Let that player leave the block and arrive at the challenge
    // point before the following counter-carry takes over possession.
    const closing = smoothstep(progress, 0.06, 0.86);
    desired = {
      x: base.x + (target.x - base.x) * closing,
      z: base.z + (target.z - base.z) * closing,
    };
  } else if (player.position === "GK") {
    const ownGoalSide = player.attacksRight ? -1 : 1;
    const ownGoalBounds = ownGoalSide < 0 ? [-48.5, -38] as const : [38, 48.5] as const;
    if (action.type === "shot") {
      // Read the shot's path and get across the goal before it arrives. The
      // keeper is still driven through the same acceleration-limited match
      // simulation as every other player, so this is an attempted save rather
      // than a teleport or a guaranteed outcome.
      const shotEnd = worldPoint(action.targetX, action.targetY);
      const goalLineX = ownGoalSide * 48.2;
      const shotTravelX = shotEnd.x - source.x;
      const goalLineProgress = Math.abs(shotTravelX) > 0.01
        ? clamp((goalLineX - source.x) / shotTravelX, 0, 1)
        : 1;
      const predictedCrossingZ = source.z + (shotEnd.z - source.z) * goalLineProgress;
      const reaction = smoothstep(progress, 0.12, 0.58);
      desired = {
        x: clamp(base.x + (goalLineX - base.x) * reaction, ownGoalBounds[0], ownGoalBounds[1]),
        z: clamp(base.z + (clamp(predictedCrossingZ, -4.4, 4.4) - base.z) * reaction, -5.4, 5.4),
      };
    } else {
      desired = {
        x: clamp(base.x + (ball.x - base.x) * 0.075, ownGoalBounds[0], ownGoalBounds[1]),
        z: clamp(base.z + (ball.z - base.z) * 0.24, -5.4, 5.4),
      };
    }
  } else {
    const distance = Math.hypot(ball.x - base.x, ball.z - base.z);
    const isGoalKickLike = action.type === "goal-kick";
    const pressTrigger = offBall === "High press" ? 46 : offBall === "Low block" ? 27 : offBall === "Press on goal kicks" ? (isGoalKickLike ? 48 : 20) : 35;
    const pressWindow = clamp((pressTrigger - distance) / Math.max(12, pressTrigger * 0.68), 0, 1);
    const rolePress = player.position === "FWD" ? 0.72 : player.position === "MID" ? 0.9 : player.position === "DEF" ? 0.68 : 0.12;
    // Style is an instruction about defensive behaviour as well as the next
    // attack: counter teams hold a deeper block and concede harmless space,
    // while high press teams squeeze higher and close passing options sooner.
    const stylePressScale = player.style === "Counter attack" ? 0.72
      : player.style === "High press" ? 1.18
        : 0.82;
    const instructionPressScale = offBall === "High press" ? 1.42
      : offBall === "Low block" ? 0.62
        : offBall === "Press on goal kicks" ? (isGoalKickLike ? 1.5 : 0.32)
          : offBall === "Protect the centre" ? 0.76
            : 0.96;
    // A press is a coordinated job: the first player closes the carrier,
    // nearby teammates screen the next pass, and everyone else protects the
    // block instead of chasing the same ball into a crowd.
    const pressingRoleScale = player.pressingRole === "primary" ? 1.35
      : player.pressingRole === "cover" ? 0.52
        : player.pressingRole === "hold" ? 0.04 : 1;
    const transitionPressBoost = transition === "defending"
      ? transitionPlan === "Counter-press" ? 1.65
        : transitionPlan === "Counter-attack" ? 0.72
          : transitionPlan === "Regroup" ? 0.42
            : transitionPlan === "Hold shape" ? 0.68
              : transitionPlan === "Release quickly" ? 0.9 : 1.12
      : 1;
    const press = pressWindow * pressIntensity * rolePress * stylePressScale * instructionPressScale * transitionPressBoost * pressingRoleScale;
    const styleLineBias = player.style === "Counter attack" ? -4 : player.style === "High press" ? 1.5 : 0;
    const instructionLineBias = offBall === "High press" ? 5 : offBall === "Low block" ? -8.5 : offBall === "Press on goal kicks" ? (isGoalKickLike ? 3.5 : -1.5) : 0;
    const transitionLineBias = transition === "defending"
      ? transitionPlan === "Counter-press" ? 2
        : transitionPlan === "Counter-attack" ? -3.5
          : transitionPlan === "Regroup" ? -5
            : transitionPlan === "Hold shape" ? -1
              : transitionPlan === "Release quickly" ? 0.5 : -1.5
      : 0;
    // A deep line and low block must move the back four far enough that the
    // difference is legible in the broadcast. The midfield follows more
    // cautiously and forwards remain higher as counter outlets.
    const blockLineFactor = player.position === "DEF" ? 1 : player.position === "MID" ? 0.68 : 0.28;
    const lineAdvance = clamp((defensiveLine - 50) * 0.22 + styleLineBias + instructionLineBias + transitionLineBias, -23, 20);
    const transitionFollowScale = transition === "defending"
      ? transitionPlan === "Counter-press" ? 1.12
        : transitionPlan === "Counter-attack" ? 0.82
          : transitionPlan === "Regroup" ? 0.68
            : transitionPlan === "Hold shape" ? 0.48
              : transitionPlan === "Release quickly" ? 0.92 : 0.76
      : 1;
    const roleFollow = player.position === "DEF" ? 0.2 : player.position === "MID" ? 0.16 : player.position === "FWD" ? 0.08 : 0.035;
    const instructionChase = offBall === "High press" ? 0.78
      : offBall === "Press on goal kicks" ? (isGoalKickLike ? 0.82 : 0.08)
        : offBall === "Mid block" ? 0.24
          : offBall === "Low block" ? 0.1
            : offBall === "Protect the centre" ? 0.16 : 0.2;
    const transitionChase = transition === "defending"
      ? transitionPlan === "Counter-press" ? 1.45
        : transitionPlan === "Counter-attack" ? 0.48
          : transitionPlan === "Regroup" ? 0.2
            : transitionPlan === "Hold shape" ? 0.12 : 0.55
      : 1;
    // Pressing instructions affect pursuit distance, not only commentary.
    // Lower intensity and a low block leave the opponent room; a press steps
    // the front line out and brings midfield support behind it.
    const chase = pressWindow * pressIntensity * instructionChase * transitionChase * pressingRoleScale
      * (player.position === "FWD" ? 0.76 : player.position === "MID" ? 0.64 : 0.34);
    const follow = clamp((roleFollow + press * 0.22 + chase) * transitionFollowScale, 0, 0.82);
    const forceWideCentrality = clamp(1 - Math.abs(ball.z) / 19, 0, 1);
    const lateralFollow = (0.16 + compactness * 0.28) + press * 0.09
      + (offBall === "Force play wide" ? -0.085 * forceWideCentrality : 0);
    const styleBlockWidth = player.style === "Counter attack" ? -0.16 : player.style === "High press" ? 0.08 : 0;
    const instructionBlockWidth = offBall === "Protect the centre" ? -0.24 : offBall === "Force play wide" ? -0.13 : offBall === "Low block" ? -0.08 : 0;
    const defensiveLaneScale = clamp(1.22 - compactness * 0.44 + styleBlockWidth + instructionBlockWidth, 0.58, 1.3);
    desired = {
      x: base.x + (ball.x - base.x) * follow + direction * (lineAdvance * blockLineFactor + (player.position === "FWD" ? 0.5 : 0)),
      z: base.z * defensiveLaneScale + clamp((ball.z - base.z) * lateralFollow, -4.6, 4.6) + phaseOffset * 0.35,
    };
    if (player.pressingRole === "cover" && action.type === "pass" && action.targetPlayerId) {
      const screenPoint = {
        x: ball.x + (target.x - ball.x) * 0.42,
        z: ball.z + (target.z - ball.z) * 0.42,
      };
      const screenWeight = clamp(pressWindow * pressIntensity * instructionPressScale * transitionPressBoost * 0.42, 0, 0.34);
      desired = {
        x: desired.x + (screenPoint.x - desired.x) * screenWeight,
        z: desired.z + (screenPoint.z - desired.z) * screenWeight,
      };
    }
  }

  // Individual instructions adjust off-ball movement around the collective shape.
  // Restart duties and the named ball carrier retain their explicit destinations.
  if (!isRestart && player.id !== action.playerId && player.id !== action.targetPlayerId) {
    const instruction = player.instruction;
    const flank = base.z < -1 ? -1 : base.z > 1 ? 1 : (player.phase % 2 < 1 ? -1 : 1);
    if (hasBall && player.position !== "GK") {
      if (instruction === "Get forward" || instruction === "Run in behind") desired.x += direction * (instruction === "Run in behind" ? 6 : 4);
      if (instruction === "Come short") { desired.x -= direction * 4; desired.z += (ball.z - desired.z) * 0.22; }
      if (instruction === "Stay wider" || instruction === "Roam wide") desired.z += flank * (instruction === "Stay wider" ? 4 : 2.5);
      if (instruction === "Overlap") { desired.x += direction * 4; desired.z += flank * 3; }
      if (instruction === "Stay central" || instruction === "Step into midfield") desired.z *= 0.78;
    }
    if (!hasBall && player.position !== "GK") {
      if (instruction === "Hold position") desired = { x: base.x + (desired.x - base.x) * 0.35, z: base.z + (desired.z - base.z) * 0.35 };
      if (instruction === "Press aggressively" || instruction === "Press from front") {
        const pressure = clamp(1 - Math.hypot(ball.x - base.x, ball.z - base.z) / 32, 0, 1) * 0.38;
        desired.x += (ball.x - desired.x) * pressure;
        desired.z += (ball.z - desired.z) * pressure;
      }
      if (instruction === "Tight marking" && player.markPlayerId) {
        desired.x += (ball.x - desired.x) * 0.12;
      }
    }
  }
  // Let the team recover its shape between passages without teleporting back
  // to the starting formation every time a 15-minute segment advances.
  return {
    x: clamp(base.x + (desired.x - base.x) * (1 - recovery), -52, 52),
    z: clamp(base.z + (desired.z - base.z) * (1 - recovery), -34, 34),
  };
}

/** A raised main-stand broadcast position framed around the pitch and saved bowl. */
export function getStadiumBroadcastFrame({
  innerWidth,
  innerDepth,
  maxStandHeight,
  viewportAspect,
  verticalFovDegrees = 54,
  viewpoint = "broadcast",
}: StadiumBroadcastFrameInput): StadiumBroadcastFrame {
  // Raise the main-stand camera so the full playing surface reads clearly in
  // the compact laptop broadcast window, while keeping the saved bowl visible.
  const viewAngleDegrees = viewpoint === "stand" ? 25 : 36;
  const viewAngle = (viewAngleDegrees * Math.PI) / 180;
  const targetY = Math.max(4, Math.min(9, maxStandHeight * 0.14));
  const verticalFov = (verticalFovDegrees * Math.PI) / 180;
  const aspect = Math.max(0.75, viewportAspect);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);
  // Fit the playing area first, then pull the camera back far enough to clear
  // the home ground's own near stand and roof. This keeps large custom bowls
  // from placing the broadcast camera inside a tier or concourse.
  const pitchWidthWithContext = Math.max(108, Math.min(aspect < 1.3 ? 122 : 114, innerWidth * 1.02));
  const pitchDepthWithContext = Math.max(80, Math.min(aspect < 1.3 ? 116 : 94, innerDepth * 1.02));
  const projectedPitchDepth = pitchDepthWithContext * Math.sin(viewAngle);
  const fitDepth = projectedPitchDepth / (2 * Math.tan(verticalFov / 2)) * 1.04;
  const fitWidth = pitchWidthWithContext / (2 * Math.tan(horizontalFov / 2)) * 1.02;
  // Put the broadcast camera in the saved near-side stand, not beyond the
  // whole stadium footprint. Framing from outside the bowl made the far stand
  // sit behind the projected players and left too much roof and sky visible.
  const yaw = (5 * Math.PI) / 180;
  const nearStandClearance = Math.max(48, (innerDepth * 0.52 - 4) / (Math.cos(viewAngle) * Math.cos(yaw)));
  const distance = Math.max(54, fitDepth, fitWidth, nearStandClearance);
  const horizontalDistance = distance * Math.cos(viewAngle);

  return {
    targetY,
    distance,
    position: [
      horizontalDistance * Math.sin(yaw),
      targetY + distance * Math.sin(viewAngle),
      horizontalDistance * Math.cos(yaw),
    ],
    minDistance: Math.max(48, distance * 0.96),
    maxDistance: distance * 1.18,
    viewAngleDegrees,
  };
}

import type { TacticalPhasePlan } from "./game";

