import test from "node:test";
import assert from "node:assert/strict";
import { estimateScoutingReport, estimateScoutingDuration, estimateScoutedAttribute, getScoutingSchedule, rankScoutingLeads } from "./scouting-estimates";

test("scouting schedules account for travel, match access, familiarity and report depth", () => {
  const base = { quality: 70, previousReports: 0, regionalExpertise: 0, travel: "Local" as const, matchAvailable: true, detail: "Standard" as const };
  const local = getScoutingSchedule(base);
  assert.equal(local.days, 7, "a standard local assessment with a typical scout takes seven days");
  const distant = getScoutingSchedule({ ...base, travel: "International", matchAvailable: false, detail: "Comprehensive" });
  assert.equal(distant.days - local.days, 12);
  const familiar = getScoutingSchedule({ ...base, regionalExpertise: 16, previousReports: 1 });
  assert.equal(familiar.familiarity, 2);
  const input = { playerId: "p", clubId: "c", assignment: 1, ability: 60, potential: 80, value: 100000, scoutQuality: 60, age: 17, position: "MID" };
  assert.ok(estimateScoutingReport({ ...input, detail: "Comprehensive" }).confidence > estimateScoutingReport(input).confidence);
});

test("reports are reproducible, uncertain and improve with repeat observation", () => {
  const input = { playerId: "p-42", clubId: "club-a", assignment: 1, ability: 71, potential: 86, value: 12000000, scoutQuality: 60, age: 19, position: "MID", attributes: { passing: 82, vision: 78, pace: 54, tackling: 50 }, personality: "Professional" };
  const first = estimateScoutingReport(input);
  assert.deepEqual(first, estimateScoutingReport(input));
  const repeat = estimateScoutingReport({ ...input, assignment: 3 });
  assert.ok(repeat.confidence > first.confidence);
  assert.ok(repeat.attributeOffset < first.attributeOffset);
  assert.notDeepEqual(first, repeat);
  assert.ok(first.strengths.length && first.weaknesses.length && first.financialDemand > 0);
  assert.equal(estimateScoutedAttribute("p-42", "passing", 82, undefined), 82);
  assert.ok(estimateScoutingDuration(90) < estimateScoutingDuration(40));
  assert.ok(estimateScoutingDuration(60, 2) > estimateScoutingDuration(60));
});

test("scouts can disagree and area leads respond to observed quality", () => {
  const input = { playerId: "p-5", clubId: "club", assignment: 1, ability: 65, potential: 80, value: 1000000, scoutQuality: 55, age: 20, position: "MID" };
  assert.notDeepEqual(estimateScoutingReport({ ...input, scoutId: "scout-a" }), estimateScoutingReport({ ...input, scoutId: "scout-b" }));
  const candidates = Array.from({ length: 50 }, (_, i) => ({ id: "p-" + i, ability: 40 + i, potential: 55 + i, age: 20 }));
  const options = { assignmentId: "brief", ability: 95, expertise: 15, limit: 5, evaluate: (p: typeof candidates[number]) => p };
  const ranked = rankScoutingLeads(candidates, options);
  assert.equal(ranked.length, 5);
  assert.deepEqual(ranked, rankScoutingLeads(candidates, options));
  assert.ok(ranked.every(p => p.ability >= 80));
  assert.notDeepEqual(ranked, rankScoutingLeads(candidates, { ...options, ability: 25, expertise: 0 }));
});

test("development briefs favour upside while current-ability briefs favour readiness", () => {
  const candidates = [
    { id: "ready", ability: 80, potential: 81, age: 18 },
    { id: "prospect", ability: 60, potential: 95, age: 16 },
  ];
  const options = { assignmentId: "priority", ability: 100, expertise: 0, limit: 1, evaluate: (p: typeof candidates[number]) => p };
  assert.equal(rankScoutingLeads(candidates, { ...options, priority: "Current ability" })[0].id, "ready");
  assert.equal(rankScoutingLeads(candidates, { ...options, priority: "Development potential" })[0].id, "prospect");
});
