import test from "node:test";
import assert from "node:assert/strict";
import type { AreaScoutingAssignment, Career } from "./game";
import { getScoutingCoverage } from "./scouting-coverage";

function survey(overrides: Partial<AreaScoutingAssignment> = {}): AreaScoutingAssignment {
  return {
    id: "survey", scope: "nation", targetId: "England", targetLabel: "England",
    commissionedDate: "2026-06-01", availableDate: "2026-07-01",
    managerId: "manager", clubId: "club", status: "Complete", resultPlayerIds: [],
    ...overrides
  };
}

function coverage(date: string, assignments: AreaScoutingAssignment[]) {
  return getScoutingCoverage({
    clubId: "club", calendarDate: date, areaScoutingAssignments: assignments,
    clubs: [{ country: "England", region: "Yorkshire" }]
  } as unknown as Pick<Career, "clubId" | "calendarDate" | "areaScoutingAssignments" | "clubs">);
}

test("completed surveys decay over time and remain scoped to the club", () => {
  const assignments = [survey(), survey({ clubId: "other", targetId: "France" }), survey({ status: "In progress", targetId: "Germany" })];
  const find = (date: string, id: string) => coverage(date, assignments).find(a => a.scope === "nation" && a.id === id)?.awareness;
  assert.equal(find("2026-07-01", "England"), 70);
  assert.equal(find("2027-07-01", "England"), 53);
  assert.equal(find("2026-07-01", "France"), 0);
  assert.equal(find("2026-07-01", "Germany"), 0);
  assert.equal(find("2026-06-30", "England"), 0);
});

test("a fresh regional survey restores local awareness", () => {
  const areas = coverage("2028-07-01", [survey(), survey({ scope: "region", targetId: "England::Yorkshire", availableDate: "2028-07-01" })]);
  assert.equal(areas.find(a => a.scope === "region" && a.id === "England::Yorkshire")?.awareness, 90);
});
