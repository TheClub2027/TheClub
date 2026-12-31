import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createStadiumDistrictTrees } from "../app/stadium-district-trees";

test("district trees retain their positions and use at most four draw batches", () => {
  const scene = new THREE.Scene();
  const trees = createStadiumDistrictTrees(21);
  for (let index = 0; index < 80; index++) trees.add(index * 8, 90, .8);
  trees.flush(scene);
  assert.ok(scene.children.length <= 4);
  const meshes = scene.children as THREE.InstancedMesh[];
  assert.ok(meshes.every(mesh => mesh.isInstancedMesh));
  assert.equal(meshes[0].count, 80);
  const matrix = new THREE.Matrix4();
  meshes[0].getMatrixAt(0, matrix);
  const position = new THREE.Vector3().setFromMatrixPosition(matrix);
  assert.ok(Math.abs(position.y - 1.85 * .8) < .0001);
  assert.equal(position.z, 90);
  assert.ok(meshes.slice(2).every(mesh => mesh.instanceColor));
  for (const mesh of meshes) { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
});
