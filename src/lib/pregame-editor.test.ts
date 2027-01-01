import test from "node:test";
import assert from "node:assert/strict";
import type { Career, Club, Player } from "./game";
import { applyPreGamePatch, createPreGamePatch } from "./pregame-editor";
import { getTable } from "./game";
import { stageCompetitionRule, activateCompetitionRules } from "./competition-rules";

const club = (id: string) => ({ id, name: "Town " + id, shortName: "Town " + id, city: "Town", region: "North", leagueId: "premier", balance: 1000 } as Club);
const player = { id: "test-player", name: "Alex", overall: 60, injury: "Ankle" } as Player;
const world = () => ({ clubs: ["a", "b", "c", "d"].map(club), players: [{ ...player }], season: 1, fixtures: [], news: [] } as unknown as Career);

test("pre-game patches carry edited fields into a separate career without changing its history", () => {
  const before = world();
  const after = { ...before, clubs: before.clubs.map(c => c.id === "a" ? { ...c, balance: 4000 } : c),
    players: [{ ...player, overall: 72, injury: undefined }] };
  const patch = createPreGamePatch(before, after);
  const target = { ...world(), id: "different-career", news: [{ headline: "Keep" }] } as unknown as Career;
  const applied = applyPreGamePatch(target, JSON.parse(JSON.stringify(patch)));
  assert.equal(applied.clubs[0].balance, 4000);
  assert.equal(applied.players[0].overall, 72);
  assert.equal(applied.players[0].injury, undefined);
  assert.equal(applied.id, target.id);
  assert.deepEqual(applied.news, target.news);
  assert.equal(target.clubs[0].balance, 1000);
});

test("competition points are validated and affect live standings", () => {
  const base = world();
  assert.throws(() => stageCompetitionRule(base, "premier", { name: "Test League", legs: 2, winPoints: 2, drawPoints: 3 }));
  const active = activateCompetitionRules(stageCompetitionRule(base, "premier", { name: "Test League", legs: 2, winPoints: 2, drawPoints: 1 }));
  const played = { ...active, fixtures: [{ leagueId: "premier", homeClubId: "a", awayClubId: "b", played: true, homeGoals: 2, awayGoals: 0 },
    { leagueId: "premier", homeClubId: "c", awayClubId: "d", played: true, homeGoals: 1, awayGoals: 1 }] } as unknown as Career;
  const table = getTable(played, "premier");
  assert.equal(table.find(row => row.clubId === "a")?.points, 2);
  assert.equal(table.find(row => row.clubId === "c")?.points, 1);
});

test("player statistics and disciplinary edits are reviewed and survive a new career", async () => {
  const { getEditorChanges } = await import("./editor-review");
  const before = world();
  const after = { ...before, players: [{ ...before.players[0], internationalCaps: 12,
    yellowCardsThisSeason: 3, seasonStats: { appearances: 8, goals: 2, assists: 1, cleanSheets: 0, minutes: 630 } }] };
  const changes = getEditorChanges(before, after);
  assert.ok(changes.some(change => change.field === "seasonStats"));
  assert.ok(changes.some(change => change.field === "internationalCaps"));
  const patch = createPreGamePatch(before, after);
  const restored = applyPreGamePatch(world(), JSON.parse(JSON.stringify(patch)));
  assert.deepEqual(restored.players[0].seasonStats, after.players[0].seasonStats);
  assert.equal(restored.players[0].yellowCardsThisSeason, 3);
  assert.equal(restored.players[0].internationalCaps, 12);
});
