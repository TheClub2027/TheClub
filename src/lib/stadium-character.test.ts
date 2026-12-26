import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { getStadiumCharacter, stadiumSeatAccent } from "./stadium-character";
import { addStadiumConstructionDetails } from "../app/stadium-construction-details";

test("stadium character is stable and varies by club, stand and design", () => {
  const a = getStadiumCharacter("club-a", "Clocktower brick", "north", "heritage");
  assert.deepEqual(a, getStadiumCharacter("club-a", "Clocktower brick", "north", "heritage"));
  assert.equal(a.frame, "masonry");
  assert.notEqual(a.seed, getStadiumCharacter("club-b", "Clocktower brick", "north", "heritage").seed);
  assert.notEqual(a.seed, getStadiumCharacter("club-a", "Clocktower brick", "south", "heritage").seed);
  assert.equal(getStadiumCharacter("club-a", "Clocktower brick", "north", "glass").frame, "glass");
  assert.equal(getStadiumCharacter("club-a", "Clocktower brick", "north", "open-bank").roofDetail, "none");
});

test("seat accents remain a minority of each block", () => {
  for (const id of ["a", "b", "c", "d", "e"]) {
    const character = getStadiumCharacter(id, "Railway truss", "east", "truss");
    let accents = 0;
    for (let row = 0; row < 20; row++) for (let col = 0; col < 100; col++)
      if (stadiumSeatAccent(character, col, row, 0)) accents++;
    assert.ok(accents < 600, `${id}: ${accents} accents`);
  }
});

test("exterior fittings are batched and have finite transforms on every side", () => {
  for (const side of ["north", "east", "south", "west"] as const) {
    const parent = new THREE.Group();
    addStadiumConstructionDetails({ parent, id: "club-a", architecture: "Railway truss", side,
      profile: "truss", span: 100, outerRadius: 55, topY: 18, facadeHeight: 8,
      roof: "Lattice roof", facade: "Ribbed metal", primary: "#b41b31", accent: "#e3c45d",
      connected: { min: -48, max: 48 } });
    let batches = 0;
    parent.traverse(object => {
      if (object instanceof THREE.InstancedMesh) {
        batches++;
        assert.ok(object.count > 0);
        assert.ok(Array.from(object.instanceMatrix.array).every(Number.isFinite));
      }
    });
    assert.equal(batches, 2);
  }
});
