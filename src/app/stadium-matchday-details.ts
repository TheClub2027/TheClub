import * as THREE from "three";

/** Small, reusable pitchside fixtures. Instancing keeps these inexpensive even
 * on grounds with a large number of seats and architectural elements. */
export function addStadiumMatchdayDetails(scene: THREE.Scene, primary: string, secondary: string) {
  const group = new THREE.Group();
  const transforms = new THREE.Object3D();
  const install = (geometry: THREE.BufferGeometry, material: THREE.Material, positions: [number, number, number][]) => {
    const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
    positions.forEach(([x, y, z], index) => {
      transforms.position.set(x, y, z);
      transforms.updateMatrix();
      mesh.setMatrixAt(index, transforms.matrix);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const corners: [number, number, number][] = [];
  for (const x of [-52.5, 52.5]) for (const z of [-34, 34]) corners.push([x, 1.12, z]);
  install(new THREE.CylinderGeometry(0.028, 0.034, 1.8, 8), new THREE.MeshStandardMaterial({ color: "#ede9d7", roughness: 0.6 }), corners);
  install(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 10), new THREE.MeshStandardMaterial({ color: "#474b41" }), corners.map(([x, , z]) => [x, 0.25, z]));
  const flagGeometry = new THREE.PlaneGeometry(0.52, 0.32, 4, 2);
  const vertices = flagGeometry.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    vertices.setZ(i, Math.sin((x + 0.26) * 8) * 0.045);
  }
  flagGeometry.computeVertexNormals();
  const flagMaterial = new THREE.MeshStandardMaterial({ color: secondary || primary, side: THREE.DoubleSide, roughness: 0.85 });
  for (const [x, , z] of corners) {
    const flag = new THREE.Mesh(flagGeometry, flagMaterial);
    flag.position.set(x - Math.sign(x) * 0.26, 1.88, z);
    flag.castShadow = true;
    group.add(flag);
  }
  // Surface grilles sit outside the touchlines. Underground pipes stay hidden.
  const grilles: [number, number, number][] = [];
  const slats: [number, number, number][] = [];
  for (const z of [-35.35, 35.35]) {
    for (let x = -48; x <= 48; x += 4) {
      grilles.push([x, 0.24, z]);
      for (let j = -2; j <= 2; j++) slats.push([x + j * 0.19, 0.258, z]);
    }
  }
  install(new THREE.BoxGeometry(1.12, 0.025, 0.28), new THREE.MeshStandardMaterial({ color: "#424a45", roughness: 0.85 }), grilles);
  install(new THREE.BoxGeometry(0.055, 0.015, 0.24), new THREE.MeshStandardMaterial({ color: "#89908a", metalness: 0.35, roughness: 0.6 }), slats);
  scene.add(group);
}
