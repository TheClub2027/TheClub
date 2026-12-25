import * as THREE from "three";
import { getStadiumCharacter, type StadiumCharacter } from "../lib/stadium-character";
import type { StadiumArchitecture } from "../lib/game";
import type { StandProfile, StandSide } from "../lib/stadium-designs";

type DetailOptions = {
  parent: THREE.Object3D; id: string; architecture?: StadiumArchitecture; side: StandSide;
  profile: StandProfile; span: number; outerRadius: number; topY: number; facadeHeight: number;
  roof: string; facade: string; primary: string; accent: string; connected: { min: number; max: number };
};

/** Batched architectural fittings, positioned in the stand's outward-facing coordinates. */
export function addStadiumConstructionDetails(options: DetailOptions) {
  const { parent, id, architecture, side, profile, span, outerRadius, topY, facadeHeight, roof, facade, primary, accent, connected } = options;
  const character = getStadiumCharacter(id, architecture, side, profile);
  const group = new THREE.Group();
  const long = side === "north" || side === "south";
  const sign = side === "north" || side === "west" ? -1 : 1;
  const radius = outerRadius + 4;
  group.position.set(long ? 0 : sign * radius, 0, long ? sign * radius : 0);
  group.rotation.y = side === "north" ? Math.PI : side === "east" ? Math.PI / 2 : side === "west" ? -Math.PI / 2 : 0;
  parent.add(group);
  // The local x axis is reversed for north/east; transform saved deck bounds accordingly.
  const reverse = side === "north" || side === "east";
  const min = reverse ? -connected.max : connected.min;
  const max = reverse ? -connected.min : connected.max;
  const width = max - min;
  const boxes: { x: number; y: number; z: number; w: number; h: number; d: number; color: string; tilt?: number }[] = [];
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, tilt = 0) =>
    boxes.push({ x, y, z, w, h, d, color, tilt });
  const beamMatrices: { matrix: THREE.Matrix4; color: string }[] = [];
  const dummy = new THREE.Object3D();
  const beam = (a: THREE.Vector3, b: THREE.Vector3, thickness: number, color: string) => {
    const direction = b.clone().sub(a);
    if (direction.length() < 0.01) return;
    dummy.position.copy(a).add(b).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    dummy.scale.set(thickness, direction.length(), thickness);
    dummy.updateMatrix();
    beamMatrices.push({ matrix: dummy.matrix.clone(), color });
  };
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const frame: StadiumCharacter["frame"] = facade === "Brick & stone" ? "masonry" : facade === "Curtain glass" ? "glass" : facade === "Ribbed metal" ? "steel" : character.frame;
  const count = Math.max(3, Math.round(Math.min(width, span + 8) / character.bayWidth));
  const bay = width / count;
  const open = facade === "Open terrace" || profile === "open-bank" || profile === "terrace";
  // Recessed entrances, door stiles, canopy brackets and glazing breaks give each bay depth.
  for (let index = 0; index < count; index++) {
    const x = min + (index + 0.5) * bay;
    const entrance = index % (3 + character.seed % 2) === 1;
    if (open) {
      // Open terraces expose the raking structure and a low safety rail.
      box(x - bay / 2, 1.25, .05, .16, 2.4, .22, character.trim);
      box(x, 2.3, .05, bay, .12, .18, character.trim);
      if (index % 2 === 0) beam(v(x - bay / 2, .25, -.1), v(x + bay / 2, 2.2, -.1), .09, character.trim);
      continue;
    }
    if (entrance) {
      box(x, 1.65, 0.14, Math.min(2.7, bay * .58), 2.85, .2, "#263b38");
      box(x, 1.65, .28, .1, 2.8, .14, character.trim);
      box(x, 3.2, .25, Math.min(3.2, bay * .66), .23, .35, character.trim);
      box(x, 3.55, .85, Math.min(3.8, bay * .76), .22, 1.8, primary, .04);
      for (const edge of [-1, 1]) {
        box(x + edge * .32, 1.6, .4, .07, .55, .12, "#b9b4a1");
        beam(v(x + edge * 1.45, 2.75, .22), v(x + edge * 1.45, 3.42, 1.5), .055, "#687873");
      }
      box(x, .12, 1.15, Math.min(3.7, bay * .72), .16, 2.1, "#a7a59a");
      box(x, 3.39, .43, Math.min(3.1, bay * .64), .12, .22, accent);
    } else if (frame !== "masonry" && frame !== "timber") {
      box(x, 1.7, .12, bay * .67, 1.55, .16, character.glazing);
      box(x, 1.7, .23, .1, 1.65, .18, character.trim);
      box(x, .9, .23, bay * .7, .16, .28, character.trim);
    }
    if (frame === "masonry") {
      box(x - bay / 2, facadeHeight * .52, .18, .48, facadeHeight - .8, .46, character.trim);
      box(x - bay / 2, facadeHeight - .35, .23, .8, .3, .6, character.trim);
      box(x, 4.05, .2, bay * .7, .22, .4, character.trim);
    } else if (frame === "glass" || frame === "steel") {
      box(x - bay / 2, facadeHeight * .53, .25, frame === "steel" ? .25 : .16, facadeHeight - .6, .48, character.trim);
      if (frame === "steel" && index % 2 === 0) {
        beam(v(x - bay * .4, 3.9, .4), v(x + bay * .4, Math.max(4.3, facadeHeight - .5), .4), .1, character.trim);
      }
      if (frame === "glass" && index % 3 === 0) {
        for (let louvre = 0; louvre < 3; louvre++) box(x, 4.2 + louvre * .35, .28, bay * .72, .09, .34, character.trim);
      }
    } else {
      box(x - bay / 2, facadeHeight * .5, .22, .5, facadeHeight - .5, .55, character.trim);
      if (frame === "timber") box(x, 4.1, .23, bay * .86, .22, .48, "#8b765e");
    }
  }
  if (!open) box((min + max) / 2, facadeHeight + .15, .03, width + .6, .3, .8, character.trim);
  // Roof-edge parapets, drainage and structural features follow the chosen roof.
  if (!open && roof !== "Open sky" && character.roofDetail !== "none") {
    const roofY = topY + 2.4;
    box((min + max) / 2, roofY - .35, .05, width, .2, .35, "#596968");
    const supports = Math.max(2, Math.min(6, Math.floor(width / (17 + character.seed % 5))));
    for (let i = 0; i <= supports; i++) {
      const x = min + 1 + (width - 2) * i / supports;
      box(x, roofY - .5, .05, .34, .42, .65, character.trim);
      if (character.roofDetail === "mast" && i % 2 === 0) {
        const h = 5 + character.seed % 5;
        beam(v(x, roofY - 1, 0), v(x, roofY + h, -1), .22, character.trim);
        beam(v(x, roofY + h, -1), v(x, roofY - .3, -10), .055, "#687b79");
        beam(v(x, roofY + h, -1), v(x, roofY - .3, 1), .065, "#687b79");
      } else if (character.roofDetail === "fin") {
        box(x, roofY + .28, -1.5, .22, 1.15, 3.5, character.trim, -.12);
      } else if (character.roofDetail === "arch" || character.roofDetail === "portal") {
        beam(v(x, roofY - 1.4, .1), v(x, roofY + 1.1, -3.8), .16, character.trim);
        beam(v(x, roofY + 1.1, -3.8), v(x, roofY - .8, -8.5), .14, character.trim);
      }
    }
  }
  const makeBatch = (geometry: THREE.BufferGeometry, matrices: { matrix: THREE.Matrix4; color: string }[]) => {
    if (!matrices.length) { geometry.dispose(); return; }
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .74, metalness: .12 }), matrices.length);
    matrices.forEach((entry, i) => { mesh.setMatrixAt(i, entry.matrix); mesh.setColorAt(i, new THREE.Color(entry.color)); });
    mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  };
  const boxMatrices = boxes.map(entry => {
    dummy.position.set(entry.x, entry.y, entry.z);
    dummy.rotation.set(entry.tilt ?? 0, 0, 0);
    dummy.scale.set(entry.w, entry.h, entry.d);
    dummy.updateMatrix();
    return { matrix: dummy.matrix.clone(), color: entry.color };
  });
  makeBatch(new THREE.BoxGeometry(1, 1, 1), boxMatrices);
  makeBatch(new THREE.CylinderGeometry(1, 1, 1, 6), beamMatrices);
}
