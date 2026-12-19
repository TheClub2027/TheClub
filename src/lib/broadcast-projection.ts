
/** Perspective camera shared by the club broadcast artwork and live markers.
 * Pitch coordinates are metres, with positive z nearest the main camera. */
export function projectBroadcastGround(x: number, z: number, height = 0) {
  const depth = Math.max(0.58, 1 - z * 0.28 / 34);
  return { x: 500 + x * 6.35 / depth, y: 325 + (z * 2.8 - height * 5.8) / depth };
}

export function broadcastViewportPoint(x: number, z: number, width: number, height: number) {
  const scale = Math.min(width / 1000, height / 560);
  const point = projectBroadcastGround(x, z);
  return { left: (width - 1000 * scale) / 2 + point.x * scale,
    top: (height - 560 * scale) / 2 + point.y * scale };
}

export function stadiumBroadcastSeed(value: string) {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}
