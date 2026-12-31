import * as THREE from "three";
import { stadiumCharacterSeed } from "../lib/stadium-character";

/** Grounded street furniture in the pedestrian ring. All repeated fittings
 * share instanced geometry and materials. The four road approaches stay clear. */
export function addStadiumForecourt(parent: THREE.Object3D, id: string, innerX: number, innerZ: number, accent: string) {
  const seed = stadiumCharacterSeed(id + ":forecourt");
  const batches: Record<string, { matrix: THREE.Matrix4; color: string }[]> = { box: [], cylinder: [] };
  const dummy = new THREE.Object3D();
  const count = Math.max(12, Math.round((innerX + innerZ) / 12));
  for (let i = 0; i < count; i++) {
    const angle = (i + .5) / count * Math.PI * 2;
    // Leave a clear route at each cardinal entrance.
    if (Math.abs(Math.sin(angle * 2)) < .38) continue;
    const x = Math.cos(angle) * (innerX + 27);
    const z = Math.sin(angle) * (innerZ + 24);
    const yaw = Math.atan2(Math.cos(angle) / (innerX + 27), Math.sin(angle) / (innerZ + 24));
    const place = (shape: "box" | "cylinder", lx: number, y: number, lz: number, w: number, h: number, d: number, color: string) => {
      dummy.position.set(x + lx * Math.cos(yaw) + lz * Math.sin(yaw), y, z - lx * Math.sin(yaw) + lz * Math.cos(yaw));
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      batches[shape].push({ matrix: dummy.matrix.clone(), color });
    };
    if ((i + seed) % 3 === 0) {
      // Raised planted bed with coping and low shrubs.
      place("box", 0, .08, 0, 5.8, .38, 1.9, "#756f60");
      place("box", 0, .29, 0, 5.95, .12, 2.02, "#b1a995");
      place("box", 0, .36, 0, 5.5, .08, 1.55, "#534b37");
      for (let shrub = -3; shrub <= 3; shrub++)
        place("cylinder", shrub * .72, .64, 0, .38, .52 + (shrub % 2 === 0 ? .15 : 0), .38, shrub % 2 ? "#526b3d" : "#6b8049");
    } else {
      // Timber slats on anchored steel bench legs.
      for (const leg of [-1, 1]) {
        place("box", leg * 1.15, .24, 0, .14, .55, .72, "#47534e");
        place("box", leg * 1.15, .58, -.3, .12, .9, .12, "#47534e");
      }
      for (let slat = 0; slat < 4; slat++) place("box", 0, .52, -.25 + slat * .17, 2.8, .11, .13, "#896e50");
      for (let slat = 0; slat < 2; slat++) place("box", 0, .77 + slat * .21, -.32, 2.8, .15, .11, "#896e50");
      place("cylinder", 2, .4, 0, .3, .85, .3, "#46534c");
      place("cylinder", 2, .83, 0, .32, .09, .32, accent);
    }
  }
  for (const shape of ["box", "cylinder"] as const) {
    const entries = batches[shape];
    if (!entries.length) continue;
    const geometry = shape === "box" ? new THREE.BoxGeometry(1, 1, 1) : new THREE.CylinderGeometry(1, 1, 1, 7);
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .9 }), entries.length);
    entries.forEach((entry, index) => { mesh.setMatrixAt(index, entry.matrix); mesh.setColorAt(index, new THREE.Color(entry.color)); });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
