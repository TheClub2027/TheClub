import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, createOwnershipCareer } from "./game";
import { getWorkspaceInsight } from "./workspace-insights";

test("workspaces produce bounded, read-only briefings from the active career", () => {
  const career = createCareer("Briefing QA", "WPR");
  const before = structuredClone(career);
  const pages = ["overview", "inbox", "newsroom", "archive", "world", "squad", "tactics", "training", "medical",
    "analytics", "season-desk", "fixtures", "international", "calendar", "table", "transfers", "scouting",
    "staff-database", "staff", "board", "stadium", "succession", "finance", "commercial", "clubhouse",
    "academy", "jobs", "manager-career", "intelligence", "management-desk", "manager-studio"];
  for (const page of pages) {
    const briefing = getWorkspaceInsight(career, page);
    assert.ok(briefing, page);
    assert.equal(briefing.metrics.length, 3, page);
    assert.ok(briefing.metrics.every(m => m.label && m.value && m.detail), page);
  }
  assert.deepEqual(career, before);
  assert.equal(getWorkspaceInsight(career, "settings"), null);
});

test("ownership and unemployment respect workspace visibility", () => {
  const owner = createOwnershipCareer("Owner QA", "WPR");
  assert.ok(getWorkspaceInsight(owner, "ownership"));
  assert.ok(getWorkspaceInsight(owner, "finance"));
  assert.equal(getWorkspaceInsight(owner, "tactics"), null);
  const unemployed = { ...createCareer("Job QA", "WPR"), unemployed: true };
  assert.ok(getWorkspaceInsight(unemployed, "jobs"));
  assert.equal(getWorkspaceInsight(unemployed, "squad"), null);
});

test("availability reflects injuries and missing history is not presented as a result", () => {
  const career = createCareer("Availability QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && (!p.squadLevel || p.squadLevel === "First team"))!;
  const changed = { ...career, players: career.players.map(p => p.id === player.id ? { ...p, injuryWeeksRemaining: 4 } : p) };
  assert.equal(getWorkspaceInsight(changed, "medical")!.metrics[0].value,
    String(changed.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16 &&
      (!p.squadLevel || p.squadLevel === "First team") && (p.injuryWeeksRemaining ?? 0) > 0).length));
  assert.equal(getWorkspaceInsight({ ...career, matchArchive: [], fixtures: [], domesticCupFixtures: [], continentalFixtures: [] }, "fixtures")!.metrics[0].value, "None scheduled");
});
