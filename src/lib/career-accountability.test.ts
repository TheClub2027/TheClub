import test from "node:test";
import assert from "node:assert/strict";
import { addCareerCommitment, advanceCareerDays, createCareer, getCalendarDate, getClub, normalizeCareer, settleCareerCommitment } from "./game";

test("commitments persist, resolve once and affect board confidence", () => {
  let c = createCareer("Commitment QA", "WPR");
  const initial = getClub(c).boardTrust;
  c = addCareerCommitment(c, "Board", "Budget", "Review the scouting budget", "2026-07-03");
  const id = c.careerCommitments![0].id;
  c = settleCareerCommitment(c, id, "Kept", "Budget reviewed");
  assert.equal(getClub(c).boardTrust, Math.min(100, initial + 3));
  assert.equal(settleCareerCommitment(c, id, "Broken", "Again"), c);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(c)));
  assert.deepEqual(restored.careerCommitments, c.careerCommitments);
  assert.deepEqual(restored.careerConnections, c.careerConnections);
});
test("missed deadlines are reviewed once on calendar advance", () => {
  let c = createCareer("Overdue QA", "WPR");
  c = addCareerCommitment(c, "Manager", "Objectives", "Review squad plan", "2026-07-02");
  const next = advanceCareerDays(c, 3);
  assert.equal(next.careerCommitments?.[0].status, "Broken");
  assert.equal(next.careerConnections?.[0].trust, 45);
  assert.equal(advanceCareerDays(next, 1).careerConnections?.[0].trust, 45);
  assert.ok(getCalendarDate(next) > "2026-07-02");
});
