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
};

export type BroadcastActionMotion = {
  id?: string;
  clubId: string;
  playerId: string;
  targetPlayerId?: string;
  type: "pass" | "carry" | "shot";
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
  const ball = {
    x: source.x + (target.x - source.x) * smoothstep(progress, 0.18, 1),
    z: source.z + (target.z - source.z) * smoothstep(progress, 0.18, 1),
  };
  const lateral = clamp((target.z - source.z) * 0.28, -4.5, 4.5);
  const phaseOffset = Math.sin(player.phase + progress * Math.PI * 1.5);
  let desired = base;

  if (hasBall) {
    if (player.id === action.playerId) {
      const carrierProgress = action.type === "carry" ? smoothstep(progress, 0.18, 0.96) * 0.82 : smoothstep(progress, 0, 0.48) * 0.1;
      desired = {
        x: source.x + (target.x - source.x) * carrierProgress,
        z: source.z + (target.z - source.z) * carrierProgress,
      };
    } else if (player.id === action.targetPlayerId && action.type === "pass") {
      const runAhead = player.position === "FWD" ? 2.2 : player.position === "MID" ? 0.8 : 0;
      const receiving = smoothstep(progress, 0.08, 0.9);
      desired = {
        x: base.x + (target.x + direction * runAhead - base.x) * receiving,
        z: base.z + (target.z - base.z) * receiving,
      };
    } else {
      const forwardRun = player.position === "FWD" ? 3.2 : player.position === "MID" ? 1.7 : player.position === "DEF" ? 0.65 : 0.08;
      const lateralShift = player.position === "FWD" ? 0.24 : player.position === "MID" ? 0.16 : player.position === "DEF" ? 0.08 : 0.02;
      desired = {
        x: base.x + direction * forwardRun * smoothstep(progress, 0.05, 0.8) + lateral * lateralShift,
        z: base.z + clamp((ball.z - base.z) * lateralShift, -4.2, 4.2) + phaseOffset * (player.position === "FWD" ? 1.1 : 0.65),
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
    const press = player.position === "DEF" ? clamp(1 - distance / 30, 0, 1) * 0.22 : 0;
    const follow = player.position === "DEF" ? 0.27 + press : player.position === "MID" ? 0.2 : 0.1;
    desired = {
      x: base.x + (ball.x - base.x) * follow + direction * (player.position === "FWD" ? 0.5 : 0),
      z: base.z + clamp((ball.z - base.z) * (follow + 0.08), -4.6, 4.6) + phaseOffset * 0.35,
    };
  }

  // Out-of-play transitions should settle back into the player's own shape.
  return {
    x: clamp(base.x + (desired.x - base.x) * (1 - recovery), -52, 52),
    z: clamp(base.z + (desired.z - base.z) * (1 - recovery), -34, 34),
  };
}

/** A high touchline broadcast position, framed around the pitch inside the saved ground. */
export function getStadiumBroadcastFrame({
  innerWidth,
  innerDepth,
  maxStandHeight,
  viewportAspect,
  verticalFovDegrees = 45,
}: StadiumBroadcastFrameInput): StadiumBroadcastFrame {
  // A lower touchline angle shows the actual pitch inside its own ground.
  // The camera sits above the near stand roofline but avoids the overhead-plan
  // look that makes the players and pitch difficult to read.
  const viewAngleDegrees = 27;
  const viewAngle = (viewAngleDegrees * Math.PI) / 180;
  const targetY = Math.max(8, Math.min(17, maxStandHeight * 0.2));
  const verticalFov = (verticalFovDegrees * Math.PI) / 180;
  const aspect = Math.max(0.75, viewportAspect);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);
  const projectedGroundDepth = innerDepth * 2 * Math.cos(viewAngle) + maxStandHeight * 0.55 * Math.sin(viewAngle);
  const fitDepth = projectedGroundDepth / (2 * Math.tan(verticalFov / 2)) * 1.02;
  const fitWidth = innerWidth / Math.tan(horizontalFov / 2) * 1.02;
  const distance = Math.max(68, fitDepth, fitWidth);
  const yaw = (4 * Math.PI) / 180;
  const horizontalDistance = distance * Math.cos(viewAngle);

  return {
    targetY,
    distance,
    position: [
      horizontalDistance * Math.sin(yaw),
      targetY + distance * Math.sin(viewAngle),
      horizontalDistance * Math.cos(yaw),
    ],
    minDistance: Math.max(58, distance * 0.68),
    maxDistance: Math.min(440, distance * 1.45),
    viewAngleDegrees,
  };
}

