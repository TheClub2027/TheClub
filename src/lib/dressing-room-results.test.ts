import test from "node:test";
import assert from "node:assert/strict";
import { getDressingRoomResultTension } from "./game";

test("dressing-room response accounts for captain support, personality and form", () => {
  const supportive = { personality: "Natural leader" as const, managerRapport: 75 };
  const fiery = { personality: "Fiery" as const, managerRapport: 40 };
  assert.equal(getDressingRoomResultTension(20, supportive, "win", 0), 16);
  assert.equal(getDressingRoomResultTension(20, fiery, "loss", 6), 28);
  assert.equal(getDressingRoomResultTension(20, null, "draw", 1), 21);
  assert.equal(getDressingRoomResultTension(99, fiery, "loss", 30), 100);
  assert.equal(getDressingRoomResultTension(1, supportive, "win", 0), 0);
});
