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
  // Lift the broadcast camera above the main stand so the near roof does not
  // cover the pitch. Keep the saved ground dimensions in frame for small and
  // large clubs instead of fitting the surrounding campus.
  const viewAngleDegrees = 52;
  const viewAngle = (viewAngleDegrees * Math.PI) / 180;
  const targetY = Math.max(5, Math.min(10, maxStandHeight * 0.14));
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
