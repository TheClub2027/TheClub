export type BroadcastPhotoProfile = "local" | "civic" | "terrace" | "roofed";

/** Choose a camera plate from the saved ground's scale and construction. */
export function getBroadcastPhotoProfile(ground: { capacity: number; architecture?: string; standTiers: Record<string, number> }): BroadcastPhotoProfile {
  const maximumTier = Math.max(...Object.values(ground.standTiers));
  if (ground.capacity >= 15000 || maximumTier >= 3) return "roofed";
  if (["Civic colonnade", "Riverside glass", "Lakeside canopy", "Garden bowl"].includes(ground.architecture ?? "")) return "civic";
  if (ground.capacity < 6500 && maximumTier === 1) return "local";
  return "terrace";
}

/** Maps pitch metres to the full, contained broadcast image.
 * Touchline anchors are measured on each camera backdrop. */
export function broadcastPhotoViewportPoint(x: number, z: number, width: number, height: number, profile: BroadcastPhotoProfile) {
  const sourceWidth = 1672;
  const sourceHeight = 941;
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const length = Math.max(0, Math.min(1, (x + 52.5) / 105));
  const depth = Math.max(0, Math.min(1, (z + 34) / 68));
  // Camera plate touchlines, measured on the 1672 × 941 stand-side image.
  const farInset = profile === "civic" ? .065 : profile === "local" ? .12 : .184;
  const nearInset = .005;
  // Perspective interpolation keeps equal metre intervals compressed at the far side.
  const perspective = .72;
  const screenDepth = depth * (1 - perspective) / (1 - perspective * depth);
  const inset = farInset + (nearInset - farInset) * screenDepth;
  const nx = inset + length * (1 - inset * 2);
  const farY = profile === "roofed" ? .50 : profile === "local" ? .51 : profile === "civic" ? .445 : .463;
  const nearY = profile === "civic" ? .79 : profile === "local" ? .83 : .835;
  const ny = farY + (nearY - farY) * screenDepth;
  return { left: (width - sourceWidth * scale) / 2 + nx * sourceWidth * scale,
    top: (height - sourceHeight * scale) / 2 + ny * sourceHeight * scale };
}
