import test from "node:test";
import assert from "node:assert/strict";
import { generatePositionAttributes, naturalAttributeRole, rebalancePositionAttributes } from "./position-attribute-model";
import { playerFootballQuality, POSITION_WEIGHTS } from "./squad-quality";
import type { Position } from "./game";
import { getWorldPlayerDetails } from "./world-database";

test("generated attributes follow position and overall across ability bands", () => {
  for (const position of ["GK","DEF","MID","FWD"] as Position[]) {
    for (const overall of [25,45,63,80,94]) {
      for (let i=0;i<40;i++) {
        const attributes = generatePositionAttributes("sample-" + i, overall, position);
        const core = POSITION_WEIGHTS[position].reduce((sum,[key,weight]) => sum + attributes[key]! * weight, 0);
        assert.ok(Math.abs(core - overall) <= 1, position + " " + overall + ": " + core);
        assert.ok(Object.values(attributes).every(value => value >= 1 && value <= 99));
        if (position === "GK") {
          assert.ok(attributes.finishing < attributes.handling, "keepers should have stronger handling than finishing");
          assert.ok(attributes.shotStopping! > attributes.finishing + Math.min(20, overall - 10));
        }
        if (position === "FWD") assert.ok(attributes.finishing > attributes.tackling + Math.min(10, overall - 10));
        if (position === "DEF") assert.ok(attributes.tackling > attributes.finishing + Math.min(12, overall - 10));
        if (position === "MID") assert.ok(attributes.passing > attributes.handling + Math.min(20, overall - 10));
      }
    }
  }
});

test("profiles are deterministic and training growth remains visible", () => {
  const base = generatePositionAttributes("keeper", 63, "GK");
  assert.deepEqual(base, generatePositionAttributes("keeper", 63, "GK"));
  const trained = generatePositionAttributes("keeper", 63, "GK", { handling: 3 });
  assert.equal(trained.handling, base.handling + 3);
  assert.equal(trained.finishing, base.finishing);
  assert.ok(playerFootballQuality({ position: "GK", overall: 63, attributes: base }) === 63);
});

test("legacy profiles repair exaggerated unrelated skills and preserve core variation", () => {
  const old = { ...generatePositionAttributes("legacy", 63, "GK"), finishing: 60, shooting: 65 };
  const repaired = rebalancePositionAttributes(old, 63, "GK");
  assert.ok(repaired.finishing <= 37);
  assert.ok(repaired.shooting <= 39);
  assert.equal(playerFootballQuality({ position: "GK", overall: 63, attributes: repaired }), 63);
});

test("world database uses the same position-shaped attributes", () => {
  for (let i=1;i<=30;i++) {
    const player = getWorldPlayerDetails("world-" + String(i).padStart(5,"0"))!;
    assert.deepEqual(player.attributes, generatePositionAttributes(player.id, player.overall, player.position, {}, naturalAttributeRole(player)));
  }
});

test("specialist roles shape attributes while keeping overall ability stable", () => {
  const defensive = generatePositionAttributes("same", 65, "MID", {}, "CDM");
  const creative = generatePositionAttributes("same", 65, "MID", {}, "CAM");
  assert.ok(defensive.tackling > creative.tackling);
  assert.ok(creative.vision > defensive.vision);
  for (const attributes of [defensive, creative]) {
    const core = POSITION_WEIGHTS.MID.reduce((sum, [key, weight]) => sum + attributes[key]! * weight, 0);
    assert.ok(Math.abs(core - 65) <= 1);
  }
  const wide = generatePositionAttributes("same", 65, "FWD", {}, "RW");
  const striker = generatePositionAttributes("same", 65, "FWD", {}, "Po");
  assert.ok(wide.crossing > striker.crossing);
  assert.ok(striker.finishing > wide.finishing);
  assert.equal(naturalAttributeRole({ position: "MID", detailedPositionProficiency: { CM: 85, CDM: 100 } }), "CDM");
  assert.equal(naturalAttributeRole({ position: "MID", editorPositionOrder: ["CAM"], detailedPositionProficiency: { CDM: 100 } }), "CAM");
});
