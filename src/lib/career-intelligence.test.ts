import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub } from "./game";
import { describeIntelligence, getCareerIntelligence } from "./career-intelligence";
import { getCareerDecisionReviews, recordCareerDecision } from "./career-decisions";
import { projectCareerScenario, getSeasonStorylines } from "./career-scenarios";
import { applyEvidenceTactics, recommendTactics } from "./tactical-adviser";
import { getDevelopmentDesk, getRecruitmentDesk, getGroundOutlook } from "./career-development";

test("career intelligence uses managed-club evidence and handles a new season", () => {
  const career = createCareer("Intelligence QA", "WPR");
  const data = getCareerIntelligence(career);
  assert.equal(data.club.id, career.clubId);
  assert.ok(data.squad.every(p => p.clubId === career.clubId));
  assert.ok(describeIntelligence(data).length > 0);
  assert.ok(getDevelopmentDesk(career).every(p => p.headroom >= 0));
  assert.equal(getGroundOutlook(career).stadiumName, getClub(career).stadium.name);
  assert.ok(getRecruitmentDesk(career).every(p => p.report === null || p.report.currentAbility >= 0));
  assert.ok(Array.isArray(getSeasonStorylines(career)));
});

test("decision journal persists immutably and scopes entries to the manager", () => {
  const career = createCareer("Journal QA", "WPR");
  assert.equal(recordCareerDecision(career, { kind: "Finance", note: "  " }), career);
  const saved = recordCareerDecision(career, { kind: "Tactical plan", note: "Protect the centre", fixtureId: "next" });
  assert.equal(career.decisionJournal, undefined);
  assert.equal(getCareerDecisionReviews(saved)[0].decision.note, "Protect the centre");
  assert.equal(getCareerDecisionReviews({ ...saved, clubId: "elsewhere" }).length, 0);
});

test("scenario and advice are explicit and do not mutate the career", () => {
  const career = createCareer("Scenario QA", "WPR");
  const before = career.style;
  const base = projectCareerScenario(career, { weeklyWageChange: 0, transferSpend: 0, attendanceChange: 0, pointsChange: 0 });
  assert.equal(base.projectedNet, base.baselineNet);
  const scenario = projectCareerScenario(career, { weeklyWageChange: 1000, transferSpend: 5000, attendanceChange: 0, pointsChange: 4 });
  assert.equal(scenario.netChange, -57000);
  assert.equal(scenario.pointsChange, 4);
  assert.equal(recommendTactics(career).confidence, "Low");
  const applied = applyEvidenceTactics(career);
  assert.equal(career.style, before);
  assert.equal(applied.style, recommendTactics(career).style);
  assert.equal(applyEvidenceTactics({ ...career, unemployed: true }).unemployed, true);
});
