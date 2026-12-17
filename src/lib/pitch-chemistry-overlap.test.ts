import test from "node:test";
import assert from "node:assert/strict";
import { getSharedPitchMinutes } from "./game";

test("chemistry counts only simultaneous time on the pitch", () => {
  const starter = { enteredAt: 0, leftAt: 60 };
  const replacement = { enteredAt: 60, leftAt: 90 };
  const earlierSub = { enteredAt: 30, leftAt: 75 };
  assert.equal(getSharedPitchMinutes(starter, replacement), 0);
  assert.equal(getSharedPitchMinutes(starter, earlierSub), 30);
  assert.equal(getSharedPitchMinutes(replacement, earlierSub), 15);
  assert.equal(getSharedPitchMinutes(earlierSub, replacement), 15);
  assert.equal(getSharedPitchMinutes({ enteredAt: 0, leftAt: 90 }, replacement), 30);
  assert.equal(getSharedPitchMinutes({ enteredAt: 0, leftAt: 42 }, replacement), 0);
});
