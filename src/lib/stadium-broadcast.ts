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

/** A high touchline broadcast position, framed around the pitch inside the saved ground. */
export function getStadiumBroadcastFrame({
  innerWidth,
  innerDepth,
  maxStandHeight,
  viewportAspect,
  verticalFovDegrees = 45,
}: StadiumBroadcastFrameInput): StadiumBroadcastFrame {
  // Frame the saved ground from an elevated touchline broadcast position. The
  // lower angle shows the pitch against its seating bowl instead of reading
  // like an architect's aerial plan, while the distance clears the near stand.
  const viewAngleDegrees = 34;
  const viewAngle = (viewAngleDegrees * Math.PI) / 180;
  const targetY = Math.max(8, Math.min(18, maxStandHeight * 0.28));
  const verticalFov = (verticalFovDegrees * Math.PI) / 180;
  const aspect = Math.max(0.75, viewportAspect);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);
  const projectedGroundDepth = innerDepth * 2 * Math.cos(viewAngle) + maxStandHeight * Math.sin(viewAngle);
  const fitDepth = projectedGroundDepth / (2 * Math.tan(verticalFov / 2)) * 1.08;
  const fitWidth = innerWidth / Math.tan(horizontalFov / 2) * 1.08;
  const distance = Math.max(82, fitDepth, fitWidth);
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

