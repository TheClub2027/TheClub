import test from "node:test";
import assert from "node:assert/strict";
import { getFoulSanction } from "./match-discipline";

test("bookings and straight dismissals retain their distinct causes", () => {
  const base = { tackling: 55, composure: 55, minute: 60, booked: false };
  assert.deepEqual(getFoulSanction({ ...base, roll: .1 }), { type: "yellow-card" });
  assert.deepEqual(getFoulSanction({ ...base, booked: true, roll: .04 }), { type: "red-card", dismissalType: "second-yellow" });
  assert.deepEqual(getFoulSanction({ ...base, booked: true, roll: .001 }), { type: "red-card", dismissalType: "straight-red" });
  assert.equal(getFoulSanction({ ...base, roll: .9 }), null);
});

test("discipline risk responds to composure, tackling and late fatigue", () => {
  const base = { roll: .17, tackling: 80, composure: 80, minute: 45, booked: false };
  assert.equal(getFoulSanction(base), null);
  assert.equal(getFoulSanction({ ...base, tackling: 30, composure: 30 })?.type, "yellow-card");
  assert.equal(getFoulSanction({ ...base, roll: .155, tackling: 55, composure: 55, minute: 95 })?.type, "yellow-card");
});
