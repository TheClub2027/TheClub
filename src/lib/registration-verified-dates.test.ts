import test from "node:test";
import assert from "node:assert/strict";
import { isRegistrationOpen, registrationPeriods } from "./registration-calendar";

// Liga Portugal / SJPF 2026–27 general periods, and LFP's published deadline.
test("Portuguese general windows exclude the restricted loan extension", () => {
  assert.equal(registrationPeriods("Portugal", 2026).find(period => period.window === "Summer")?.closes, "2026-09-04");
  assert.equal(isRegistrationOpen("Portugal", "2026-09-07"), false);
  assert.equal(isRegistrationOpen("Portugal", "2027-02-01", 1439), true);
  assert.equal(isRegistrationOpen("Portugal", "2027-02-02"), false);
});

test("French registration closes at 20:00 local time", () => {
  assert.equal(isRegistrationOpen("France", "2027-02-01", 1199), true);
  assert.equal(isRegistrationOpen("France", "2027-02-01", 1200), false);
});
