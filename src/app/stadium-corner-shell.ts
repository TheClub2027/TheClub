import * as THREE from "three";

/** A closed stepped concrete volume, swept between two angular joints. */
export function createCornerDeckShell(point: (progress: number, tier: number, row: number) => THREE.Vector3,
  tier: number, rows: number, from: number, to: number, capStart: boolean, capEnd: boolean) {
  const positions: number[] = [];
  const segments = Math.max(2, Math.ceil(32 * (to - from)));
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    for (const p of [a, b, c, a, c, d]) positions.push(p.x, p.y, p.z);
  };
  const at = (p: number, row: number, y?: number) => {
    const v = point(p, tier, row);
    if (y !== undefined) v.y = y;
    return v;
  };
  const floor = .45;
  for (let segment = 0; segment < segments; segment++) {
    const a = from + (to - from) * segment / segments;
    const b = from + (to - from) * (segment + 1) / segments;
    for (let row = 0; row < rows; row++) {
      const a0 = at(a, row), b0 = at(b, row);
      const a1 = at(a, row + 1, a0.y), b1 = at(b, row + 1, b0.y);
      quad(a0, b0, b1, a1);
      const aNext = at(a, row + 1), bNext = at(b, row + 1);
      if (row < rows - 1) quad(a1, b1, bNext, aNext);
      else quad(a1, b1, at(b, rows, floor), at(a, rows, floor));
      if (segment === 0 && capStart)
        quad(at(a, row, floor), at(a, row), at(a, row + 1, a0.y), at(a, row + 1, floor));
      if (segment === segments - 1 && capEnd)
        quad(at(b, row, floor), at(b, row), at(b, row + 1, b0.y), at(b, row + 1, floor));
    }
    quad(at(a, 0, floor), at(b, 0, floor), at(b, 0), at(a, 0));
    quad(at(a, 0, floor), at(a, rows, floor), at(b, rows, floor), at(b, 0, floor));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}
