export type StadiumBroadcastFrameInput = {
  innerWidth: number;
  innerDepth: number;
  maxStandHeight: number;
  viewportAspect: number;
  verticalFovDegrees?: number;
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
  role?: string;
};

export type BroadcastActionMotion = {
  id?: string;
  clubId: string;
  playerId: string;
  targetPlayerId?: string;
  type: "kickoff" | "pass" | "carry" | "shot" | "corner" | "throw-in" | "free-kick";
  x: number;
  y: number;
  targetX: number;
  targetY: number;
};

/** Move a player according to their role and the current ball action. */
export function getBroadcastPlayerMotion(
  player: BroadcastPlayerMotion,
  action: BroadcastActionMotion,
  actionProgress: number,
  settle = 0,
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
  const isRestart = action.type === "corner" || action.type === "throw-in" || action.type === "free-kick";
  const attackDirection = hasBall ? direction : -direction;
  const width = clamp(player.attackingWidth ?? 50, 0, 100);
  const compactness = clamp(player.defensiveCompactness ?? 55, 0, 100) / 100;
  const pressIntensity = clamp(player.pressingIntensity ?? 55, 0, 100) / 100;
  const defensiveLine = clamp(player.defensiveLine ?? 50, 0, 100);
  const widthScale = 0.72 + width * 0.0056;
  const role = (player.role ?? "").toLowerCase();
  const wideRole = /wing|wide|full.?back|wing.?back|lateral/.test(role);
  const insideRole = /inside|inverted|roam/.test(role);
  const styleRunScale = player.style === "Counter attack" ? 1.32 : player.style === "Possession" ? 0.9 : 1;
  const mentalityRunScale = player.mentality === "Attacking" ? 1.18 : player.mentality === "Cautious" ? 0.72 : 1;
  const laneExpansion = base.z * (widthScale - 1) * (wideRole ? 1 : player.position === "FWD" ? 0.72 : 0.42);
  const ball = {
    x: source.x + (target.x - source.x) * smoothstep(progress, 0.18, 1),
    z: source.z + (target.z - source.z) * smoothstep(progress, 0.18, 1),
  };
  const lateral = clamp((target.z - source.z) * 0.28, -4.5, 4.5);
  const phaseOffset = Math.sin(player.phase + progress * Math.PI * 1.5);
  let desired = base;

  if (isRestart) {
    if (player.position === "GK") {
      const ownGoalSide = player.attacksRight ? -1 : 1;
      const ownGoalBounds = ownGoalSide < 0 ? [-48.5, -38] as const : [38, 48.5] as const;
      desired = { x: clamp(base.x + (ball.x - base.x) * 0.06, ownGoalBounds[0], ownGoalBounds[1]), z: clamp(base.z + (ball.z - base.z) * 0.16, -5.4, 5.4) };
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
      const forwardRun = (player.position === "FWD" ? 3.2 : player.position === "MID" ? 1.7 : player.position === "DEF" ? 0.65 : 0.08) * styleRunScale * mentalityRunScale;
      const lateralShift = wideRole ? 0.32 : insideRole ? 0.1 : player.position === "FWD" ? 0.24 : player.position === "MID" ? 0.16 : player.position === "DEF" ? 0.08 : 0.02;
      // Possession teams offer short angles around the current ball position.
      // The shift is deliberately modest so players try to keep the ball while
      // retaining their lanes and original position responsibilities.
      const supportDistance = Math.hypot(ball.x - base.x, ball.z - base.z);
      const supportWeight = player.style === "Possession" && action.type !== "shot"
        ? clamp((28 - supportDistance) / 28, 0, 1) * 0.18
        : 0;
      const laneTarget = base.z * (wideRole ? widthScale : 1 + (widthScale - 1) * 0.55);
      desired = {
        x: base.x + direction * forwardRun * smoothstep(progress, 0.05, 0.8) + (ball.x - base.x) * supportWeight + lateral * lateralShift,
        z: laneTarget + clamp((ball.z - base.z) * (lateralShift + supportWeight), -4.2, 4.2) + phaseOffset * (player.position === "FWD" ? 1.1 : 0.65),
      };
    }
  } else if (player.position === "GK") {
    const ownGoalSide = player.attacksRight ? -1 : 1;
    const ownGoalBounds = ownGoalSide < 0 ? [-48.5, -38] as const : [38, 48.5] as const;
    desired = {
      x: clamp(base.x + (ball.x - base.x) * 0.075, ownGoalBounds[0], ownGoalBounds[1]),
      z: clamp(base.z + (ball.z - base.z) * 0.24, -5.4, 5.4),
    };
  } else {
    const distance = Math.hypot(ball.x - base.x, ball.z - base.z);
    const pressWindow = clamp((34 - distance) / 24, 0, 1);
    const rolePress = player.position === "FWD" ? 0.72 : player.position === "MID" ? 0.9 : player.position === "DEF" ? 0.68 : 0.12;
    // Style is an instruction about defensive behaviour as well as the next
    // attack: counter teams hold a deeper block and concede harmless space,
    // while high press teams squeeze higher and close passing options sooner.
    const stylePressScale = player.style === "Counter attack" ? 0.52
      : player.style === "High press" ? 1.28
        : 0.88;
    const press = pressWindow * pressIntensity * rolePress * stylePressScale;
    const styleLineBias = player.style === "Counter attack" ? -1.8 : player.style === "High press" ? 1 : 0;
    const lineAdvance = (defensiveLine - 50) * 0.075 + styleLineBias;
    const follow = (player.position === "DEF" ? 0.2 : player.position === "MID" ? 0.16 : player.position === "FWD" ? 0.08 : 0.035) + press * 0.27;
    const lateralFollow = (0.16 + compactness * 0.28) + press * 0.09;
    const styleBlockWidth = player.style === "Counter attack" ? -0.1 : player.style === "High press" ? 0.035 : 0;
    const defensiveLaneScale = clamp(1.22 - compactness * 0.44 + styleBlockWidth, 0.62, 1.3);
    desired = {
      x: base.x + (ball.x - base.x) * follow + direction * (lineAdvance + (player.position === "FWD" ? 0.5 : 0)),
      z: base.z * defensiveLaneScale + clamp((ball.z - base.z) * lateralFollow, -4.6, 4.6) + phaseOffset * 0.35,
    };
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
}: StadiumBroadcastFrameInput): StadiumBroadcastFrame {
  // Raise the main-stand camera so the full playing surface reads clearly in
  // the compact laptop broadcast window, while keeping the saved bowl visible.
  const viewAngleDegrees = 36;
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

