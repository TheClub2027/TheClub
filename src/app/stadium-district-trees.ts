import * as THREE from "three";

/** Shared geometry and per-instance colours keep a planted district inexpensive to draw. */
export function createStadiumDistrictTrees(seed: number) {
  const trunks: THREE.Matrix4[] = [];
  const branches: THREE.Matrix4[] = [];
  const broadleaf: { matrix: THREE.Matrix4; color: string }[] = [];
  const conifers: { matrix: THREE.Matrix4; color: string }[] = [];
  const transform = new THREE.Object3D();
  const matrix = (position: THREE.Vector3, scale: THREE.Vector3, rotation = new THREE.Euler()) => {
    transform.position.copy(position);
    transform.scale.copy(scale);
    transform.rotation.copy(rotation);
    transform.updateMatrix();
    return transform.matrix.clone();
  };
  const foliage = ["#3d7547", "#52894b", "#6b914c", "#376d55", "#81934d"];
  const crownParts = [[0, 5.15, 0, 2.18], [-1.38, 4.75, .42, 1.68], [1.28, 4.82, -.36, 1.74],
    [.15, 6.25, .12, 1.55], [-.38, 5.42, -1.32, 1.42], [.48, 5.06, 1.25, 1.48], [1.52, 5.68, .64, 1.26]];
  const add = (x: number, z: number, scale: number) => {
    const treeSeed = Math.abs(Math.round(x * 7) + Math.round(z * 11) + seed);
    trunks.push(matrix(new THREE.Vector3(x, 1.85 * scale, z), new THREE.Vector3(scale, scale, scale)));
    if (treeSeed % 5 === 0) {
      for (let tier = 0; tier < 4; tier++) {
        const radius = (2.25 - tier * .32) * scale;
        conifers.push({ matrix: matrix(new THREE.Vector3(x, (3.5 + tier * .88) * scale, z),
          new THREE.Vector3(radius, (2.7 - tier * .16) * scale, radius),
          new THREE.Euler(0, (treeSeed + tier * 17) % 360 * Math.PI / 180, 0)), color: foliage[(treeSeed % 5 + tier) % 5] });
      }
    } else {
      for (const side of [-1, 1]) {
        const from = new THREE.Vector3(x, 2.6 * scale, z);
        const to = new THREE.Vector3(x + side * 1.25 * scale, 4.3 * scale, z + (side === -1 ? .34 : -.28) * scale);
        const direction = to.clone().sub(from);
        const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
        branches.push(new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(.5), rotation,
          new THREE.Vector3(.2 * scale, direction.length(), .2 * scale)));
      }
      crownParts.forEach(([dx, dy, dz, size], index) => {
        const radius = size * scale;
        broadleaf.push({ matrix: matrix(new THREE.Vector3(x + dx * scale, dy * scale, z + dz * scale),
          new THREE.Vector3(radius, radius, radius), new THREE.Euler(treeSeed % 13 * .03,
            (treeSeed + index * 29) % 360 * Math.PI / 180, treeSeed % 9 * .025)), color: foliage[(treeSeed % 5 + index) % 5] });
      });
    }
  };
  const flush = (parent: THREE.Object3D) => {
    const attach = (geometry: THREE.BufferGeometry, entries: { matrix: THREE.Matrix4; color: string }[]) => {
      if (!entries.length) { geometry.dispose(); return; }
      const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ color: "white", roughness: .96 }), entries.length);
      entries.forEach((entry, index) => { mesh.setMatrixAt(index, entry.matrix); mesh.setColorAt(index, new THREE.Color(entry.color)); });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
    };
    attach(new THREE.CylinderGeometry(.2, .34, 3.7, 7), trunks.map(matrix => ({ matrix, color: "#544b38" })));
    attach(new THREE.CylinderGeometry(.58, 1, 1, 7), branches.map(matrix => ({ matrix, color: "#62513a" })));
    attach(new THREE.IcosahedronGeometry(1, 1), broadleaf);
    attach(new THREE.ConeGeometry(1, 1, 8), conifers);
  };
  return { add, flush };
}
