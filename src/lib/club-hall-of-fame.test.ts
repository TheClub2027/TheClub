import test from "node:test";
import assert from "node:assert/strict";
import { mergeHallEvidence, updateClubHallOfFame, qualifiesForTribute, tributeCost, type HallCandidate } from "./club-hall-of-fame";

const candidate: HallCandidate = { clubId: "A", personId: "p", name: "Alex Reed", type: "Player", appearances: 40, goals: 5, seasons: 1, seasonsRecorded: [1], achievements: [] };

test("ordinary players are not inducted and exceptional service or trophies can earn induction", () => {
  assert.deepEqual(updateClubHallOfFame([], [candidate], 1), []);
  const winner = { ...candidate, achievements: [1, 2, 3, 4].map(season => ({ season, kind: "Title" as const, detail: "League" })) };
  const entries = updateClubHallOfFame([], [winner], 4);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].inductedSeason, 4);
  assert.equal(entries[0].achievements.length, 4);
  const veteran = { ...candidate, appearances: 250, goals: 80, seasons: 9 };
  assert.equal(updateClubHallOfFame([], [veteran], 9).length, 1);
});

test("evidence survives retirement and repeated updates without duplicate achievements", () => {
  const derby = { ...candidate, achievements: [{ season: 1, kind: "Derby" as const, detail: "Final goal vs rivals" }] };
  const merged = mergeHallEvidence([derby], [{ ...derby, appearances: 60, seasonsRecorded: [2], achievements: [] }, derby]);
  assert.equal(merged[0].appearances, 60);
  assert.deepEqual(merged[0].seasonsRecorded, [1, 2]);
  assert.equal(merged[0].achievements.length, 1);
  const manager = { ...candidate, type: "Manager" as const, appearances: 250, seasons: 10, achievements: [{ season: 10, kind: "Promotion" as const, detail: "Division" }] };
  const inducted = updateClubHallOfFame([], [manager], 10);
  assert.equal(inducted[0].type, "Manager");
  assert.deepEqual(updateClubHallOfFame(inducted, [], 11), inducted);
  assert.equal(updateClubHallOfFame(inducted, [manager], 11)[0].inductedSeason, 10);
});

test("recognition distinguishes long service, retirement and stand naming", () => {
  assert.equal(qualifiesForTribute(99, 4, true, "Retirement ceremony"), false);
  assert.equal(qualifiesForTribute(100, 4, false, "Testimonial match"), true);
  assert.equal(qualifiesForTribute(150, 4, false, "Stand naming"), false);
  assert.equal(qualifiesForTribute(150, 4, true, "Stand naming"), true);
  assert.equal(qualifiesForTribute(40, 5, true, "Retirement ceremony"), true);
  assert.ok(tributeCost("Testimonial match") > tributeCost("Supporter tribute"));
});

test("duplicate trophy evidence cannot inflate induction or replace newer aggregate evidence", () => {
  const title = { season: 1, kind: "Title" as const, detail: "League" };
  const repeated = { ...candidate, achievements: Array(6).fill(title) };
  assert.deepEqual(updateClubHallOfFame([], [repeated], 1), []);
  const veteran = { ...candidate, appearances: 250, goals: 80, seasons: 9 };
  const inducted = updateClubHallOfFame([], [veteran], 9);
  const replayed = updateClubHallOfFame(inducted, [veteran], 4);
  assert.equal(replayed[0].inductedSeason, 9);
  assert.ok(replayed[0].achievements.filter(item => item.kind === "Service").every(item => item.season === 9));
});
