import * as THREE from "three";

export type StructuralBeam = { from: THREE.Vector3; to: THREE.Vector3; thickness: number; color: string };

/** Draw tapered steel members in one batch while preserving each member's endpoints. */
export function createStructuralBeamBatch(members: readonly StructuralBeam[]) {
  const valid = members.filter(({ from, to, thickness }) => thickness > 0 &&
    [from.x, from.y, from.z, to.x, to.y, to.z, thickness].every(Number.isFinite) && from.distanceToSquared(to) > 1e-8);
  if (!valid.length) return null;
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.58, 1, 1, 7),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: .43, metalness: .55 }), valid.length);
  const transform = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  valid.forEach(({ from, to, thickness, color }, index) => {
    const direction = to.clone().sub(from);
    const length = direction.length();
    transform.position.copy(from).add(to).multiplyScalar(.5);
    transform.quaternion.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
    transform.scale.set(thickness, length, thickness);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
    mesh.setColorAt(index, new THREE.Color(color));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
