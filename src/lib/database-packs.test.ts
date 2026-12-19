import test from "node:test";
import assert from "node:assert/strict";
import type { Career } from "./game";
import { applyDatabasePack, createDatabasePack, parseDatabasePack } from "./database-packs";

const career = {
  clubs: [{ id: "A", name: "Amber Town", shortName: "AMB", city: "Amber", country: "England", region: "North",
    colors: ["#123456", "#abcdef"], reputation: 50, targetPosition: 12, balance: 900 }],
  players: [{ id: "P", name: "Alex Reed", age: 22, position: "GK", overall: 60, potential: 75, wage: 500, contractYears: 2, clubId: "A" }],
} as unknown as Career;

test("database packs round-trip editable records without replacing career state", () => {
  const pack = createDatabasePack(career, ["A"], { name: "Local", creator: "Manager", description: "Test" });
  pack.clubs[0].name = "Amber City";
  pack.players[0].overall = 65;
  const result = applyDatabasePack(career, JSON.parse(JSON.stringify(pack)));
  assert.equal(result.appliedClubs, 1);
  assert.equal(result.appliedPlayers, 1);
  assert.equal(result.career.clubs[0].name, "Amber City");
  assert.equal(result.career.clubs[0].balance, 900);
  assert.equal(result.career.players[0].clubId, "A");
  assert.equal(career.clubs[0].name, "Amber Town");
});

test("packs reject incompatible and malformed data and skip unknown identities", () => {
  const pack = createDatabasePack(career, ["A"], { name: "Local", creator: "Manager", description: "" });
  assert.throws(() => parseDatabasePack({ ...pack, version: 2 }), /unsupported/);
  assert.throws(() => parseDatabasePack({ ...pack, players: [{ ...pack.players[0], overall: 100 }] }), /Invalid/);
  assert.throws(() => parseDatabasePack({ ...pack, clubs: [...pack.clubs, ...pack.clubs] }), /Duplicate/);
  const result = applyDatabasePack(career, { ...pack, clubs: [{ ...pack.clubs[0], id: "unknown" }] });
  assert.equal(result.skipped, 1);
});

test("namespaced custom players can be added to an existing club", () => {
  const pack = createDatabasePack(career, ["A"], { name: "Local", creator: "Manager", description: "" });
  pack.players.push({ ...pack.players[0], id: "pack-local-2", name: "Jamie Park", clubId: "A" });
  const result = applyDatabasePack(career, pack);
  assert.equal(result.appliedPlayers, 2);
  assert.equal(result.career.players.find(p => p.id === "pack-local-2")?.clubId, "A");
  assert.equal(career.players.length, 1);
});

test("competition changes in packs are staged and invalid leagues are skipped", () => {
  const world = { ...career, clubs: Array.from({ length: 4 }, (_, i) => ({ ...career.clubs[0], id: `C${i}`, leagueId: "premier" })) };
  const pack = createDatabasePack(world, world.clubs.map(c => c.id), { name: "League", creator: "Editor", description: "" });
  pack.competitions = { premier: { name: "Northern Crown", legs: 1 }, missing: { name: "Unknown", legs: 2 } };
  const result = applyDatabasePack(world, pack);
  assert.equal(result.appliedCompetitions, 1);
  assert.equal(result.skipped, 1);
  assert.equal(result.career.pendingCompetitionRules?.premier.name, "Northern Crown");
  assert.equal(result.career.competitionRules, undefined);
  assert.throws(() => parseDatabasePack({ ...pack, competitions: { premier: { name: "Bad", legs: 9 } } }));
});

test("club identity fields round-trip and malformed badges are rejected", () => {
  const pack = createDatabasePack(career, ["A"], { name: "Identity", creator: "Editor", description: "" });
  pack.clubs[0].nickname = "The Stars";
  pack.clubs[0].badge = { shape: "shield", emblem: "star", colors: ["#123456", "#abcdef"], foundingYear: 1901 };
  pack.clubs[0].history = [{ year: 1901, title: "Founded", detail: "First season" }];
  const next = applyDatabasePack(career, pack).career;
  assert.equal(next.clubs[0].nickname, "The Stars");
  assert.equal(next.clubs[0].foundedYear, 1901);
  assert.equal(next.clubs[0].history?.[0].title, "Founded");
  assert.throws(() => parseDatabasePack({ ...pack, clubs: [{ ...pack.clubs[0], badge: { ...pack.clubs[0].badge, shape: "invalid" } }] }));
});

test("staff edits in a pack preserve employment and reject invalid ratings", () => {
  const world = structuredClone(career);
  world.clubs[0].staff = [{ id: "staff-1", name: "Alex", role: "Assistant Manager", age: 40, ability: 65, wage: 500, nationality: "English", region: "North", experience: 10, focus: "Coaching", clubId: "A", clubName: "Amber Town" }];
  const pack = createDatabasePack(world, ["A"], { name: "Staff", creator: "Editor", description: "" });
  pack.staff![0].member.name = "Morgan";
  const result = applyDatabasePack(world, pack);
  assert.equal(result.appliedStaff, 1);
  assert.equal(result.career.clubs[0].staff?.[0].name, "Morgan");
  assert.equal(result.career.clubs[0].staff?.[0].clubId, "A");
  assert.throws(() => parseDatabasePack({ ...pack, staff: [{ ...pack.staff![0], member: { ...pack.staff![0].member, ability: 100 } }] }));
});
