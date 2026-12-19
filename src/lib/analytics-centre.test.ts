import test from "node:test";
import assert from "node:assert/strict";
import type { Career, Fixture, Player } from "./game";
import { analyseFixture, compareOppositionReport, getAnalyticsFixtures, getDevelopmentEvidence, getTrainingTrend, rankBriefCandidates, updateAnalyticsBriefs } from "./analytics-centre";

const fixture = (extra: Partial<Fixture> = {}) => ({ id: "f", homeClubId: "a", awayClubId: "b", played: true, date: "2026-08-01", events: [], ...extra }) as Fixture;
const career = (extra: Partial<Career> = {}) => ({ id: "save", clubId: "a", calendarDate: "2026-08-02", players: [], fixtures: [], ...extra }) as Career;
test("missing event evidence remains unavailable and fixture archive is deduplicated", () => {
  const f = fixture();
  assert.equal(analyseFixture(f, "a").confidence, "Unavailable");
  assert.equal(analyseFixture(f, "a").summary.passAccuracy, null);
  assert.equal(getAnalyticsFixtures(career({ fixtures: [f], matchArchive: [f] })).length, 1);
  assert.equal(compareOppositionReport(career(), f), null);
});
test("match analysis uses club events and orients territory", () => {
  const f = fixture({ events: [{ id: "p", minute: 1, clubId: "a", type: "pass", x: 80, y: 50, passOutcome: "completed", description: "" },
    { id: "s", minute: 2, clubId: "b", type: "shot", expectedGoals: .2, description: "" }] });
  const result = analyseFixture(f, "a");
  assert.equal(result.summary.passAccuracy, 100);
  assert.equal(result.territory.count, 1);
  assert.equal(result.opposition.expectedGoals, .2);
});
test("recruitment briefs do not expose unscouted ability", () => {
  const p = { id: "p", position: "DEF", overall: 95, potential: 99, value: 1, clubId: "b" } as Player;
  const brief = { id: "b", title: "Defenders", position: "DEF" as const, minimumAbility: 60, minimumPotential: 65, maxValue: 1000, notes: "" };
  const c = career({ players: [p] });
  assert.equal(rankBriefCandidates(c, brief).length, 0);
  const scouted = { ...c, scoutingReports: [{ id: "r", playerId: "p", managerId: "save", clubId: "a", currentAbility: 62, potential: 70, marketValue: 500, season: 1, round: 1 }] };
  assert.equal(rankBriefCandidates(scouted, brief)[0].ability, 62);
  assert.equal(updateAnalyticsBriefs(c, [brief]).analyticsBriefs?.length, 1);
});
test("training records are scoped to the managed club", () => {
  const row = { date: "2026-08-01", playerId: "p", clubId: "a", focus: "Balanced", startOverall: 60, endOverall: 60, condition: 90, changes: {} };
  const c = career({ analyticsTrainingHistory: [row, { ...row, clubId: "b" }] });
  assert.equal(getTrainingTrend(c, "p").length, 1);
  assert.equal(getDevelopmentEvidence({ age: 20, trainingFocus: "Balanced" } as Player).latest, undefined);
});

test("duplicate archive entries retain the richer event evidence", () => {
  const detailed = fixture({ events: [{ id: "p", minute: 1, clubId: "a", type: "pass", description: "" }] });
  const c = career({ fixtures: [detailed], matchArchive: [fixture()] });
  assert.equal(getAnalyticsFixtures(c)[0].events?.length, 1);
});
