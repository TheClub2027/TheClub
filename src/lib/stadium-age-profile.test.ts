import test from "node:test";
import assert from "node:assert/strict";
import { stadiumAgeProfile } from "./stadium-age-profile";
test("old grounds show more wear than modern elite grounds", () => {
  assert.equal(stadiumAgeProfile("a",2020,85).modern,true);
  assert.equal(stadiumAgeProfile("a",2020,85).wear,0);
  assert.ok(stadiumAgeProfile("b",1900,35).wear > 0);
  assert.deepEqual(stadiumAgeProfile("b",1900,35),stadiumAgeProfile("b",1900,35));
});
