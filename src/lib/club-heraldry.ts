/** Stable visual treatments for the club's existing, saved heraldic identity. */
export function clubHeraldryStyle(identity: string) {
  let hash = 2166136261;
  for (const char of identity) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  hash = (hash ^ (hash >>> 16)) >>> 0;
  return { layout: hash % 6, border: (hash >>> 5) % 4, serif: (hash >>> 10) % 2 === 0 };
}

/** Maximum lettering widths at the lower ribbon, inside each silhouette. */
export function badgeRibbonWidth(shape: import("./game").ClubBadgeShape) {
  if (shape === "diamond" || shape === "lozenge") return 34;
  if (shape === "hexagon") return 48;
  return 48;
}

/** Conservative SVG text metrics, in em units, including non-Latin lettering. */
export function badgeTextWidth(value: string) {
  return [...value].reduce((width, char) => width + (/[MW]/u.test(char) ? 1.04
    : /[I1 .·'’]/u.test(char) ? .39 : /[^\u0000-\u024f]/u.test(char) ? 1.05 : .75), 0);
}

/** Wrap the full name into a bounded plaque, splitting unusually long words if needed. */
export function badgeNameLines(name: string, maxEm: number) {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  const pieces: string[] = [];
  for (const word of words) {
    let part = "";
    for (const char of word) {
      if (part && badgeTextWidth(part + char) > maxEm) { pieces.push(part); part = ""; }
      part += char;
    }
    if (part) pieces.push(part);
  }
  const lines: string[] = [];
  for (const piece of pieces) {
    const last = lines.length - 1;
    if (last >= 0 && badgeTextWidth(lines[last] + " " + piece) <= maxEm) lines[last] += " " + piece;
    else lines.push(piece);
  }
  return lines.length ? lines : [""];
}

export function mountedCrestSize(facadeHeight: number, span: number) {
  const height = Math.max(0, Math.min(1.9, facadeHeight * .26, span * .045));
  return { height, width: height * 128 / 136 };
}
