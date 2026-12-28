import * as THREE from "three";
import { stadiumDeckBow } from "@/lib/stadium-deck-curve";
import type { StandProfile, StandSide } from "@/lib/stadium-designs";

/** Closed stepped seating structure, with curved rows and solid end caps. */
export function createCurvedStadiumDeck(options: { profile: StandProfile; side: StandSide;
  bounds: { min: number; max: number }; radius: number; baseY: number; rows: number; run: number; rise: number }) {
  const { profile, side, bounds, radius, baseY, rows, run, rise } = options;
  const long = side === "north" || side === "south";
  const sign = side === "north" || side === "west" ? -1 : 1;
  const positions: number[] = [];
  const point = (along: number, row: number, y: number) => {
    const r = radius + row * run + stadiumDeckBow(profile, along, bounds, row / rows, rows * run);
    return long ? [along, y, sign * r] : [sign * r, y, along];
  };
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    for (const p of [a, b, c, a, c, d]) positions.push(...p);
  };
  const segments = Math.max(8, Math.ceil((bounds.max - bounds.min) / 7));
  for (let i = 0; i < segments; i++) {
    const a = bounds.min + (bounds.max - bounds.min) * i / segments;
    const b = bounds.min + (bounds.max - bounds.min) * (i + 1) / segments;
    for (let row = 0; row < rows; row++) {
      const y = baseY + row * rise;
      quad(point(a, row, y), point(b, row, y), point(b, row + 1, y), point(a, row + 1, y));
      quad(point(a, row + 1, y), point(b, row + 1, y), point(b, row + 1, y + rise), point(a, row + 1, y + rise));
      if (i === 0) quad(point(a, row, .45), point(a, row, y), point(a, row + 1, y), point(a, row + 1, .45));
      if (i === segments - 1) quad(point(b, row, .45), point(b, row, y), point(b, row + 1, y), point(b, row + 1, .45));
    }
    quad(point(a, 0, .45), point(b, 0, .45), point(b, 0, baseY), point(a, 0, baseY));
    quad(point(a, rows, .45), point(b, rows, .45), point(b, rows, baseY + rows * rise), point(a, rows, baseY + rows * rise));
    quad(point(a, 0, .45), point(a, rows, .45), point(b, rows, .45), point(b, 0, .45));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}
