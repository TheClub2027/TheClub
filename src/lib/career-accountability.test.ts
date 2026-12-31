import test from "node:test";
import assert from "node:assert/strict";
import { addCareerCommitment, advanceCareerDays, createCareer, getCalendarDate, getClub, normalizeCareer, settleCareerCommitment, renegotiateCareerCommitment } from "./game";
import { isFutureCommitmentDeadline } from "./career-accountability";

test("commitment deadlines reject invalid calendar dates", () => {
  assert.equal(isFutureCommitmentDeadline("2026-02-30", "2026-01-01"), false);
  assert.equal(isFutureCommitmentDeadline("2026-07-03", "2026-07-03"), false);
  assert.equal(isFutureCommitmentDeadline("2028-02-29", "2026-07-03"), true);
});

test("renegotiation retains a linked active agreement and its new deadline", () => {
  let career = createCareer("Renegotiation QA", "WPR");
  career = addCareerCommitment(career, "Board", "Budget", "Review funding", "2026-07-03");
  const id = career.careerCommitments!.at(-1)!.id;
  assert.equal(settleCareerCommitment(career, id, "Renegotiated", "Later"), career);
  assert.equal(renegotiateCareerCommitment(career, id, "Later", getCalendarDate(career)), career);
  const revised = renegotiateCareerCommitment(career, id, "Review funding after the window", "2026-07-06");
  assert.equal(revised.careerCommitments!.at(-2)!.status, "Renegotiated");
  assert.equal(revised.careerCommitments!.at(-1)!.previousId, id);
  assert.equal(revised.careerCommitments!.at(-1)!.status, "Active");
  const overdue = advanceCareerDays(revised, 7);
  assert.equal(overdue.careerCommitments!.at(-1)!.status, "Broken");
});

test("commitments persist, resolve once and affect board confidence", () => {
  let c = createCareer("Commitment QA", "WPR");
  const initial = getClub(c).boardTrust;
  c = addCareerCommitment(c, "Board", "Budget", "Review the scouting budget", "2026-07-03");
  const id = c.careerCommitments![0].id;
  c = settleCareerCommitment(c, id, "Kept", "Budget reviewed");
  assert.equal(getClub(c).boardTrust, Math.min(100, initial + 1));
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
