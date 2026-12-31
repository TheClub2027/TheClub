/** Relative luminance contrast for kit colours. Distances are advisory for simulated kits. */
function luminance(hex: string) {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  const rgb = [0, 2, 4].map(i => parseInt(clean.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
export function kitContrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  if (x === null || y === null) return null;
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
export function kitClash(a: string, b: string) {
  const contrast = kitContrast(a, b);
  return { contrast, risk: contrast === null ? "Unknown" : contrast < 2 ? "High" : contrast < 3 ? "Moderate" : "Low" } as const;
}
