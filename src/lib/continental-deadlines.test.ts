import test from "node:test";
import assert from "node:assert/strict";
import type { Career, Player } from "./game";
import { continentalListDeadline, continentalKnockoutWindow, isContinentalListLocked, freezeContinentalLists, freezeAIContinentalLists, continentalRegistration, saveContinentalList, continentalCupTiedIds, saveContinentalMedicalReplacement, returnContinentalMedicalPlayer } from "./continental-registration";

function fixture(round: number, date: string, played: boolean) {
  return { season: 1, competitionName: "Champions", competitionRound: round, date, played, homeClubId: "c", awayClubId: "d" };
}
function career() {
  const players = Array.from({ length: 27 }, (_, i) => ({ id: String(i), clubId: "c", age: 27, position: i < 3 ? "GK" : "MID", overall: 90 - i, squadLevel: "First team", academyHistory: [], clubHistory: [] } as unknown as Player));
  return { season: 1, clubId: "c", calendarDate: "2026-09-01", players, clubs: [{ id: "c", country: "England" }],
    continentalCompetitions: [{ season: 1, continent: "Europe", scope: "continental", name: "Champions", entrants: [{ clubId: "c" }] }],
    continentalFixtures: [fixture(1, "2026-09-16", true), fixture(2, "2026-11-18", true), fixture(3, "2027-02-10", false)] } as unknown as Career;
}

test("AI clubs freeze their own lists and retain them after transfers", () => {
  const initial = career();
  initial.clubId = "human";
  const rosters = new Map([["c", initial.players]]);
  const lists = freezeAIContinentalLists(initial, ["c"], rosters);
  assert.ok(lists.c.playerIds.length > 0);
  const changed = { ...initial, continentalListsByClub: lists, calendarDate: "2026-09-17" };
  assert.deepEqual(freezeAIContinentalLists(changed, ["c"], new Map([["c", []]] )).c.playerIds, lists.c.playerIds);
  assert.deepEqual(freezeAIContinentalLists({ ...initial, clubId: "c" }, ["c"], rosters), {});
});

test("AI knockout submissions retain a baseline and stay within three additions", () => {
  const initial = { ...career(), clubId: "human" };
  const rosters = new Map([["c", initial.players]]);
  const lists = freezeAIContinentalLists(initial, ["c"], rosters);
  const old = lists.c.playerIds;
  const improved = initial.players.map(p => !old.includes(p.id) ? { ...p, overall: 99 } : p);
  const knockout = { ...initial, players: improved, calendarDate: "2026-11-19", continentalListsByClub: lists };
  const submitted = freezeAIContinentalLists(knockout, ["c"], new Map([["c", improved]]));
  assert.deepEqual(submitted.c.knockoutBaseline, old);
  assert.ok(submitted.c.playerIds.filter(id => !old.includes(id)).length <= 3);
  assert.deepEqual(freezeAIContinentalLists({ ...knockout, continentalListsByClub: submitted }, ["c"], rosters), submitted);
});

test("initial lists freeze at the deadline and departed players do not trigger new selections", () => {
  const initial = career();
  assert.equal(continentalListDeadline(initial, "c"), "2026-09-15");
  assert.equal(isContinentalListLocked(initial, "c", "2026-09-15"), false);
  assert.equal(isContinentalListLocked(initial, "c", "2026-09-16"), true);
  const frozen = freezeContinentalLists(initial, "2026-09-16");
  assert.equal(initial.continentalListsByClub, undefined);
  assert.ok(frozen.continentalListsByClub?.c.playerIds.length);
  const changed = { ...frozen, calendarDate: "2026-09-17", players: frozen.players.map(p => p.id === "0" ? { ...p, clubId: "other" } : p) };
  assert.equal(saveContinentalList(changed, []), changed);
  assert.ok(!continentalRegistration(changed, "c").eligibleIds.has("0"));
  assert.equal(continentalRegistration(changed, "c").eligibleIds.size, frozen.continentalListsByClub!.c.playerIds.length - 1);
});

test("knockout window allows at most three cumulative additions", () => {
  const initial = career();
  const saved = saveContinentalList(initial, continentalRegistration(initial, "c").suggested);
  const window = continentalKnockoutWindow(saved, "c")!;
  assert.deepEqual(window, { opens: "2026-11-19", deadline: "2027-02-09" });
  const open = { ...saved, calendarDate: window.opens };
  assert.equal(isContinentalListLocked(open, "c"), false);
  const ids = saved.continentalListsByClub!.c.playerIds;
  // With no locally trained players the list is limited to 17, leaving reserves.
  const unused = open.players.map(p => p.id).filter(id => !ids.includes(id));
  const three = [...ids.slice(0, -3), ...unused.slice(0, 3)];
  const updated = saveContinentalList(open, three);
  assert.notEqual(updated, open);
  const four = [...ids.slice(0, -4), ...unused.slice(0, 4)];
  assert.equal(saveContinentalList(updated, four), updated);
  assert.equal(isContinentalListLocked(open, "c", "2027-02-10"), true);
});

test("players fielded for another European club are cup-tied until knockout registration", () => {
  const initial = career();
  const transferred = { ...initial, continentalFixtures: [...initial.continentalFixtures!, {
    ...initial.continentalFixtures![0], homeClubId: "other", awayClubId: "third", homePlayerIds: ["4"], awayPlayerIds: ["5"],
  }] };
  assert.deepEqual([...continentalCupTiedIds(transferred, "c")], ["4", "5"]);
  assert.ok(!continentalRegistration(transferred, "c").eligibleIds.has("4"));
  const knockout = { ...transferred, calendarDate: "2026-11-19" };
  assert.equal(continentalCupTiedIds(knockout, "c").size, 0);
});

test("medical replacements respect duration and require formal reinstatement", () => {
  const initial = career();
  const frozen = freezeContinentalLists(initial, "2026-09-16");
  const ids = frozen.continentalListsByClub!.c.playerIds;
  const originalId = ids.find(id => Number(id) >= 3)!;
  const replacementId = frozen.players.find(p => !ids.includes(p.id))!.id;
  const injured = { ...frozen, calendarDate: "2026-10-01", players: frozen.players.map(p => p.id === originalId
    ? { ...p, injury: "Knee injury", injuryStartDate: "2026-09-20", injuryInitialWeeks: 10, injuryWeeksRemaining: 10 } : p) };
  const registered = saveContinentalMedicalReplacement(injured, originalId, replacementId);
  assert.notEqual(registered, injured);
  assert.ok(continentalRegistration(registered, "c").eligibleIds.has(replacementId));
  assert.ok(!continentalRegistration(registered, "c").eligibleIds.has(originalId));
  assert.equal(returnContinentalMedicalPlayer(registered, originalId), registered);
  const fit = { ...registered, calendarDate: "2026-11-25", players: registered.players.map(p => p.id === originalId ? { ...p, injuryWeeksRemaining: 0, injury: null } : p) };
  assert.ok(!continentalRegistration(fit, "c").eligibleIds.has(originalId));
  const returned = returnContinentalMedicalPlayer(fit, originalId);
  assert.ok(continentalRegistration(returned, "c").eligibleIds.has(originalId));
  assert.ok(!continentalRegistration(returned, "c").eligibleIds.has(replacementId));
  const short = { ...injured, players: injured.players.map(p => p.id === originalId ? { ...p, injuryInitialWeeks: 4 } : p) };
  assert.equal(saveContinentalMedicalReplacement(short, originalId, replacementId), short);
});
