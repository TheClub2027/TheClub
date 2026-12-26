import test from "node:test";
import { getTransitionEvidence } from "./match-analysis";
import assert from "node:assert/strict";

test("transition evidence follows possession changes and attacking direction", () => {
  const actions: MatchEvent[] = [
    { id: "a", type: "carry", clubId: "away", minute: 10, description: "" },
    { id: "b", type: "pass", clubId: "home", minute: 11, description: "", passOutcome: "completed", passStartX: 30, x: 50 },
    { id: "c", type: "carry", clubId: "home", minute: 12, description: "" },
    { id: "d", type: "shot", clubId: "away", minute: 59, description: "" },
    { id: "e", type: "pass", clubId: "home", minute: 60, description: "", passOutcome: "completed", passStartX: 60, x: 40 },
    { id: "f", type: "carry", clubId: "away", minute: 65, description: "" },
  ];
  assert.deepEqual(getTransitionEvidence(actions, "home", true), { regains: 2, retained: 1, forwardReleases: 2 });
  assert.deepEqual(getTransitionEvidence(actions, "home", false), { regains: 2, retained: 1, forwardReleases: 0 });
});
import type { MatchEvent } from "./game";
import { getAnalystEventEvidence } from "./match-analysis";

test("evidence filters retain the defending club's pressure and observation window", () => {
  const events: MatchEvent[] = [
    { id: "pass", minute: 10, clubId: "home", type: "pass", description: "" },
    { id: "press", minute: 60, clubId: "away", type: "pass", description: "", defensiveContest: { clubId: "home", playerId: "h1", kind: "press", won: true, x: 50, y: 50 } },
    { id: "shot", minute: 70, clubId: "home", type: "shot", description: "" },
  ];
  assert.deepEqual(getAnalystEventEvidence(events, "home", "Pressure", 46, 90).map(e => e.id), ["press"]);
  assert.deepEqual(getAnalystEventEvidence(events, "home", "Passing").map(e => e.id), ["pass"]);
  assert.deepEqual(getAnalystEventEvidence(events, "home", "Chances").map(e => e.id), ["shot"]);
  assert.deepEqual(getAnalystEventEvidence(events, "home", "All", 46, 90).map(e => e.id), ["press", "shot"]);
});
import { getAnalystSummary, getMatchTerritoryCells, getPlayerContributions, getShotBreakdown, getChanceQuality } from "./match-analysis";

test("chance quality separates penalties and excludes unknown xG", () => {
  const shot = (xg?: number, penalty = false): MatchEvent => ({ id: String(xg), minute: 10, type: "shot", clubId: "home", description: "", expectedGoals: xg, isPenalty: penalty });
  const result = getChanceQuality([shot(.04), shot(.1), shot(.3), shot(.76, true), shot(), shot(NaN), { ...shot(.6), clubId: "away" }], "home");
  assert.deepEqual(result.buckets.map(b => b.attempts), [1, 1, 1, 1]);
  assert.equal(result.unclassified, 2);
  assert.equal(result.buckets[3].xg, .76);
});

test("territory cells cover the full pitch and exclude other clubs and invalid events", () => {
  const event = (id: string, x: number, y: number, clubId = "home", type: MatchEvent["type"] = "pass"): MatchEvent =>
    ({ id, x, y, clubId, type, minute: 1, description: "" });
  const result = getMatchTerritoryCells([
    event("top", 0, 0), event("bottom", 100, 100, "home", "shot"),
    event("other", 40, 40, "away"), event("invalid", NaN, 10),
    event("card", 20, 20, "home", "yellow-card"), event("middle", 50, 50, "home", "carry"),
  ], "home");
  assert.equal(result.count, 3);
  assert.equal(result.cells[0], 1);
  assert.equal(result.cells[47], 1);
  assert.equal(result.cells[28], 1);
});

test("analyst final-third shares reverse at half time and ignore unlocated events", () => {
  const event = (minute: number, x: number, type: MatchEvent["type"] = "pass"): MatchEvent =>
    ({ id: String(minute), minute, x, type, clubId: "home", description: "" });
  const result = getAnalystSummary([event(10, 80), event(30, 20), event(60, 20), event(70, 80), event(75, NaN)], "home", true);
  assert.equal(result.passes, 5);
  assert.equal(result.finalThirdShare, 50);
  assert.equal(getAnalystSummary([], "away", false).finalThirdShare, null);
});

test("territory maps face the attacking goal in both halves", () => {
  const events = [
    { id: "a", description: "Pass", type: "pass", clubId: "home", minute: 20, x: 90, y: 20 },
    { id: "b", description: "Pass", type: "pass", clubId: "home", minute: 60, x: 10, y: 80 },
  ] satisfies Parameters<typeof getMatchTerritoryCells>[0];
  const result = getMatchTerritoryCells(events, "home", true);
  assert.equal(result.count, 2);
  assert.equal(result.cells[1 * 8 + 7], 2);
});

test("passing analysis uses recorded outcomes and attacking direction", () => {
  const pass = (minute: number, start: number, end: number, passOutcome?: MatchEvent["passOutcome"]): MatchEvent =>
    ({ id: String(minute), minute, clubId: "home", type: "pass", description: "", passStartX: start, x: end, passOutcome });
  const summary = getAnalystSummary([
    pass(10, 20, 35, "completed"), pass(60, 70, 55, "completed"),
    pass(61, 30, 50, "intercepted"), pass(62, 30, 55, "out"), pass(63, 20, 40),
  ], "home", true);
  assert.equal(summary.passes, 5);
  assert.equal(summary.passAccuracy, 50);
  assert.equal(summary.progressivePasses, 2);
  assert.equal(summary.interceptions, 1);
  assert.equal(summary.misplacedPasses, 1);
  assert.equal(getAnalystSummary([pass(1, 1, 2)], "home", true).passAccuracy, null);
});

test("passing network uses completed links and rotates second-half locations", async () => {
  const { getPassingNetwork } = await import("./match-analysis");
  const pass: MatchEvent = { id: "1", clubId: "home", type: "pass", minute: 60, description: "", playerId: "a", playerName: "A",
    recipientId: "b", passOutcome: "completed", passStartX: 80, passStartY: 60, x: 60, y: 40 };
  const result = getPassingNetwork([pass, { ...pass, id: "2", passOutcome: "intercepted" }], "home", true);
  assert.equal(result.links.length, 1);
  assert.equal(result.links[0].count, 1);
  assert.equal(result.nodes.find(n => n.id === "a")?.x, 20);
  assert.equal(result.nodes.find(n => n.id === "b")?.y, 60);
  assert.equal(getPassingNetwork([pass], "away", false).nodes.length, 0);
});

test("player contributions and shot outcomes reconcile with recorded incidents", () => {
  const base = { minute: 10, clubId: "home", description: "" };
  const events: MatchEvent[] = [
    { ...base, id: "1", type: "pass", playerId: "a", playerName: "Alex", passOutcome: "completed" },
    { ...base, id: "2", type: "shot", playerId: "b", playerName: "Ben", shotOutcome: "rebound", expectedGoals: .3 },
    { ...base, id: "3", type: "shot", playerId: "b", playerName: "Ben", shotOutcome: "goal", expectedGoals: .4, isPenalty: true },
    { ...base, id: "4", type: "goal", playerId: "b", playerName: "Ben", assistPlayerId: "a", assistPlayerName: "Alex" },
    { ...base, id: "5", type: "shot", clubId: "away", shotOutcome: "missed" },
  ];
  const players = getPlayerContributions(events, "home");
  assert.equal(players.find(p => p.id === "a")?.assists, 1);
  assert.equal(players.find(p => p.id === "b")?.goals, 1);
  assert.equal(players.find(p => p.id === "b")?.shots, 2);
  assert.equal(getShotBreakdown(events, "home").penalties, 1);
  assert.equal(getShotBreakdown(events, "home").rebound, 1);
  assert.equal(getAnalystSummary(events, "home", true).onTarget, 2);
});

test("live match records pass outcomes and usable network coordinates", async () => {
  const { createCareer, startManagedMatch, advanceManagedMatch, getCareerFixture } = await import("./game");
  const { getPassingNetwork, getAnalystSummary } = await import("./match-analysis");
  let career = startManagedMatch(createCareer("Analyst QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 7182);
  career = advanceManagedMatch(career, 15);
  const match = career.activeMatch!;
  const fixture = getCareerFixture(career, match.fixtureId)!;
  const passes = match.events.filter(event => event.type === "pass");
  assert.ok(passes.length > 0);
  assert.ok(passes.some(event => event.passOutcome === "completed" && event.recipientId));
  const misplaced = passes.find(event => event.id.includes("-misplaced-"));
  assert.ok(misplaced && (misplaced.passOutcome === "loose" || misplaced.passOutcome === "intercepted"));
  assert.ok(match.events.some(event => event.id === misplaced.id + "-recovery" && event.type === "carry"));
  const network = getPassingNetwork(match.events, fixture.homeClubId, true);
  assert.ok(network.links.length > 0);
  assert.ok(network.nodes.every(node => node.x >= 0 && node.x <= 100 && node.y >= 0 && node.y <= 100));
  const summary = getAnalystSummary(match.events, fixture.homeClubId, true);
  assert.ok(summary.passAccuracy !== null && summary.passAccuracy >= 0 && summary.passAccuracy <= 100);
});
