import test from "node:test";
import assert from "node:assert/strict";
import type { Career, Player } from "./game";
import { continentalRegistration, saveContinentalList } from "./continental-registration";

test("continental lists reserve local places and exempt established young club players", () => {
  const players = Array.from({ length: 32 }, (_, i) => ({
    id: String(i), clubId: "c", age: i === 31 ? 19 : 27, dateOfBirth: i === 31 ? "2007-04-01" : "1999-04-01",
    position: i < 3 ? "GK" : "MID", overall: 90 - i, squadLevel: "First team",
    academyHistory: i >= 20 ? [0, 1, 2].map(n => ({ clubId: i < 24 || i === 31 ? "c" : "other", season: 1 - n, age: 19 - n })) : [],
    clubHistory: [],
  } as unknown as Player));
  const career = { season: 1, clubs: [{ id: "c", country: "England" }, { id: "other", country: "England" }], players } as unknown as Career;
  const result = continentalRegistration(career, "c");
  assert.ok(result.listA.length <= 25);
  assert.equal(result.listA.filter(p => p.position === "GK").length, 3);
  assert.ok(result.listB.some(p => p.id === "31"));
  assert.ok(!result.listA.some(p => p.id === "31"));
  assert.equal(result.eligibleIds.has("30"), result.listA.some(p => p.id === "30"));
  const saved = saveContinentalList({ ...career, clubId: "c" }, result.listA.map(p => p.id));
  assert.equal(saved.continentalListsByClub?.c.season, 1);
  const invalid = { ...career, clubId: "c" };
  assert.equal(saveContinentalList(invalid, ["2"]), invalid);
});

test("association-trained players cannot fill the four reserved club-trained places", () => {
  const players = Array.from({ length: 25 }, (_, i) => ({
    id: String(i), clubId: "c", age: 27, dateOfBirth: "1999-01-01", position: i < 3 ? "GK" : "MID",
    overall: 90 - i, squadLevel: "First team", clubHistory: [],
    academyHistory: i < 8 ? [0, 1, 2].map(n => ({ clubId: "other", season: -5 - n, age: 20 - n })) : [],
  } as unknown as Player));
  const career = { season: 1, clubId: "c", clubs: [{ id: "c", country: "England" }, { id: "other", country: "England" }], players } as unknown as Career;
  const result = continentalRegistration(career, "c");
  assert.equal(result.listA.length, 21);
  assert.equal(result.valid, true);
  assert.equal(saveContinentalList(career, players.map(p => p.id)), career);
});

test("established reserve and academy players can qualify for continental List B", () => {
  const players = ["Reserves", "U18", "First team"].map((squadLevel, i) => ({
    id: String(i), clubId: "c", squadLevel, age: 18, dateOfBirth: "2008-04-01",
    position: "MID", overall: 55, clubHistory: [],
    academyHistory: [0, 1].map(n => ({ clubId: "c", season: 1 - n, age: 18 - n })),
  } as unknown as Player));
  const career = { season: 1, clubs: [{ id: "c", country: "England" }], players } as unknown as Career;
  assert.deepEqual(continentalRegistration(career, "c").listB.map(p => p.id), ["0", "1", "2"]);
});

test("young senior keepers can fill mandatory List A places", () => {
  const players = Array.from({ length: 3 }, (_, i) => ({
    id: String(i), clubId: "c", squadLevel: "First team", age: 19, dateOfBirth: "2007-01-01",
    position: "GK", overall: 60 - i, clubHistory: [],
    academyHistory: [0, 1].map(n => ({ clubId: "c", season: 1 - n, age: 19 - n })),
  } as unknown as Player));
  const career = { season: 1, clubId: "c", clubs: [{ id: "c", country: "England" }], players } as unknown as Career;
  const result = continentalRegistration(career, "c");
  assert.equal(result.listA.length, 2);
  assert.equal(result.listB.length, 1);
  assert.equal(result.valid, true);
  assert.notEqual(saveContinentalList(career, result.listA.map(p => p.id)), career);
});

test("List B accepts one domestic season on loan within three consecutive seasons", () => {
  const player = { id: "p", clubId: "c", squadLevel: "First team", age: 19,
    dateOfBirth: "2007-02-01", position: "MID", overall: 65, clubHistory: [],
    academyHistory: [{ clubId: "c", season: 3, age: 18 }, { clubId: "c", season: 1, age: 16 }],
  } as unknown as Player;
  const loan = { playerId: "p", parentClubId: "c", loanClubId: "domestic", startSeason: 2,
    endSeason: 2, status: "Returned" };
  const career = { season: 3, players: [player], clubs: [{ id: "c", country: "England" },
    { id: "domestic", country: "England" }, { id: "foreign", country: "France" }], playerLoans: [loan] } as unknown as Career;
  assert.equal(continentalRegistration(career, "c").listB.length, 1);
  const foreign = { ...career, playerLoans: [{ ...loan, loanClubId: "foreign" }] } as unknown as Career;
  assert.equal(continentalRegistration(foreign, "c").listB.length, 0);
  const extended = { ...career, playerLoans: [{ ...loan, endSeason: 3 }] } as unknown as Career;
  assert.equal(continentalRegistration(extended, "c").listB.length, 0);
  const interrupted = { ...career, players: [{ ...player, academyHistory: player.academyHistory?.slice(0, 1) }] };
  assert.equal(continentalRegistration(interrupted, "c").listB.length, 0);
});
