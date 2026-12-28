import test from "node:test";
import assert from "node:assert/strict";
import { managerJobSecurity } from "./manager-job-market";

test("manager security follows increasing board pressure", () => {
  assert.deepEqual([0, 14, 15, 34, 35, 59, 60, 79, 80, 100].map(managerJobSecurity),
    ["Untouchable", "Untouchable", "Secure", "Secure", "Stable", "Stable", "Vulnerable", "Vulnerable", "Under Pressure", "Under Pressure"]);
});
