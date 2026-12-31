import test from "node:test";
import assert from "node:assert/strict";
import { applyForManagerJob, createCareer, getManagerJobVacancies, reviewManagerApplications, startJobInterview, type Career, type Player } from "./game";
import { applyReviewFocus, forecastCash, getRegistrationPolicy, getReviewActions, getSeasonPlan, getSquadNeeds, isRegisteredForLeague, isTrainedAtClub, isClubTrained, registrationContext, saveRecruitmentPriorities, saveRegistration, italianRegistrationLocked, replaceItalianRegisteredPlayer } from "./season-planning";

const career = createCareer("Planning QA", "WPR");

test("Italian domestic loans retain parent-club training credit", () => {
  const [parent, borrower] = career.clubs;
  const clubs = career.clubs.map(c => c.id === parent.id || c.id === borrower.id ? { ...c, country: "Italy" } : c);
  const season = career.season + 5;
  const player = { id: "loan-test", clubId: parent.id, age: 21, clubHistory: [
    { clubId: borrower.id, fromSeason: season - 3, toSeason: season - 1 },
  ] } as Player;
  const loans = [{ playerId: player.id, parentClubId: parent.id, loanClubId: borrower.id,
    startSeason: season - 3, endSeason: season - 1, status: "Completed" }] as NonNullable<Career["playerLoans"]>;
  const c = { clubs, season, playerLoans: loans };
  assert.equal(isTrainedAtClub(player, c), true);
  assert.equal(isTrainedAtClub({ ...player, clubId: borrower.id }, c), false);
  assert.equal(isClubTrained(player, c, "Italy"), true);
  const foreign = { ...c, clubs: clubs.map(club => club.id === parent.id ? { ...club, country: "France" } : club) };
  assert.equal(isTrainedAtClub(player, foreign), false);
  assert.equal(isClubTrained(player, foreign, "Italy"), true);
});

test("Italian list changes outside windows are limited and survive saves", () => {
  const club = { ...career.clubs.find(c => c.id === career.clubId)!, country: "Italy", leagueId: "world-italy-first" };
  const players = Array.from({ length: 8 }, (_, i) => ({
    id: `it-${i}`, clubId: club.id, age: 28, overall: 70, position: i === 6 || i === 7 ? "GK" : "DEF",
    dateOfBirth: "1998-01-01", squadLevel: "First team",
  } as Player));
  const c = { ...career, calendarDate: "2026-10-10", clubs: career.clubs.map(x => x.id === club.id ? club : x), players,
    fixtures: [{ ...career.fixtures[0], season: career.season, leagueId: club.leagueId, date: "2026-08-22" }] };
  const saved = saveRegistration(c, ["it-0", "it-1", "it-2", "it-6"]);
  assert.notEqual(saved, c);
  assert.equal(italianRegistrationLocked(saved), true);
  assert.equal(saveRegistration(saved, ["it-3"]), saved);
  const first = replaceItalianRegisteredPlayer(saved, "it-0", "it-3");
  assert.equal(isRegisteredForLeague(players[0], registrationContext(first)), true);
  assert.equal(isRegisteredForLeague(players[3], registrationContext(first)), false);
  const followingDay = { ...first, calendarDate: "2026-10-11" };
  assert.equal(isRegisteredForLeague(players[0], registrationContext(followingDay)), false);
  assert.equal(isRegisteredForLeague(players[3], registrationContext(followingDay)), true);
  const second = replaceItalianRegisteredPlayer(first, "it-1", "it-4");
  assert.notEqual(second, first);
  const loaded = JSON.parse(JSON.stringify(second)) as Career;
  assert.equal(replaceItalianRegisteredPlayer(loaded, "it-2", "it-5"), loaded);
  assert.equal(replaceItalianRegisteredPlayer(loaded, "it-3", "it-0"), loaded);
  const keeperChange = replaceItalianRegisteredPlayer(loaded, "it-6", "it-7");
  assert.notEqual(keeperChange, loaded);
  assert.equal(isRegisteredForLeague(players[7], registrationContext(keeperChange)), true);
  assert.equal(italianRegistrationLocked({ ...loaded, calendarDate: "2027-01-15" }), false);
});

test("Spanish first-team licences count players of every age", () => {
  const club = { ...career.clubs.find(c => c.id === career.clubId)!, country: "Spain", leagueId: "world-spain-second" };
  assert.equal(getRegistrationPolicy(1, "Spain").seniorLimit, 25);
  assert.equal(getRegistrationPolicy(2, "Spain").nonHomegrownLimit, null);
  const players = Array.from({ length: 26 }, (_, i) => ({
    id: `spanish-${i}`, clubId: club.id, age: i < 10 ? 18 : 26,
    overall: 80 - i, position: "DEF", squadLevel: "First team",
  } as Player));
  const c = { ...career, clubs: career.clubs.map(x => x.id === club.id ? club : x), players };
  const context = registrationContext(c);
  assert.equal(context.exempt.length, 0);
  assert.equal(context.registered.length, 25);
  assert.equal(saveRegistration(c, players.map(p => p.id)), c);
});

test("Italian lists reserve both club and association-trained places", () => {
  const club = career.clubs.find(c => c.id === career.clubId)!;
  const domestic = career.clubs.find(c => c.id !== club.id)!;
  const clubs = career.clubs.map(c => c.id === club.id ? { ...c, country: "Italy", leagueId: "italy-1" }
    : c.id === domestic.id ? { ...c, country: "Italy" } : c);
  const make = (id: string, trainingClub: string | null, overall: number) => ({
    id, clubId: club.id, age: 26, overall, position: "MID", squadLevel: "First team",
    academyHistory: trainingClub ? [0, 1, 2].map(n => ({ clubId: trainingClub, season: career.season - 6 - n, age: 20 - n })) : [],
  }) as Player;
  const players = [ ...Array.from({ length: 4 }, (_, i) => make(`club${i}`, club.id, 60)),
    ...Array.from({ length: 4 }, (_, i) => make(`local${i}`, domestic.id, 61)),
    ...Array.from({ length: 22 }, (_, i) => make(`foreign${i}`, null, 90)) ];
  const c = { ...career, clubs, players };
  const context = registrationContext(c);
  assert.equal(context.registered.length, 25);
  assert.equal(context.foreignCount, 17);
  assert.deepEqual(context.errors, []);
  assert.equal(saveRegistration(c, players.filter(p => !p.id.startsWith("local")).slice(0, 25).map(p => p.id)), c);
  const withoutLocals = registrationContext({ ...c, players: players.filter(p => !p.id.startsWith("local")) });
  assert.equal(withoutLocals.registered.length, 21);
});

test("registration respects senior limits and persists per club and season", () => {
  const players = Array.from({length: 35}, (_, i) => ({ id: `p${i}`, clubId: career.clubId, age: 25, overall: 90-i, position: "DEF",
    academyHistory: [0, 1, 2].map(n => ({ clubId: career.clubId, season: career.season - 5 - n, age: 20 - n })) }) as Player);
  const c = { ...career, players };
  const context = registrationContext(c);
  assert.equal(context.selected.size, context.policy.seniorLimit);
  assert.equal(saveRegistration(c, players.map(p => p.id)), c);
  const saved = saveRegistration(c, players.slice(0, 20).map(p => p.id));
  assert.equal(registrationContext(saved).registered.length, 20);
  assert.equal(registrationContext({ ...saved, season: saved.season + 1 }).confirmed, false);
  assert.equal(registrationContext({ ...saved, clubId: "other" }).confirmed, false);
  const otherPlayers = players.map(p => ({ ...p, id: `other-${p.id}`, clubId: "other",
    academyHistory: p.academyHistory?.map(record => ({ ...record, clubId: "other" })) }));
  const switched = { ...saved, clubId: "other", clubs: [...saved.clubs, { ...saved.clubs.find(c => c.id === career.clubId)!, id: "other" }], players: [...players, ...otherPlayers] };
  const otherSaved = saveRegistration(switched, otherPlayers.slice(0, 15).map(p => p.id));
  assert.equal(registrationContext(otherSaved).registered.length, 15);
  assert.equal(registrationContext({ ...otherSaved, clubId: career.clubId }).registered.length, 20);
});

test("reserve and academy players require promotion before league registration", () => {
  const first = { id: "first", clubId: career.clubId, age: 23, overall: 65, squadLevel: "First team" } as Player;
  const reserve = { ...first, id: "reserve", squadLevel: "Reserves" } as Player;
  const youth = { ...first, id: "youth", age: 19, squadLevel: "U18" } as Player;
  const c = { ...career, players: [first, reserve, youth] };
  assert.deepEqual(registrationContext(c).players.map(p => p.id), ["first"]);
  assert.equal(saveRegistration(c, ["reserve"]), c);
});

test("English senior lists distinguish divisions, birth cutoffs and incoming loans", () => {
  assert.equal(getRegistrationPolicy(1, "England").nonHomegrownLimit, 17);
  assert.equal(getRegistrationPolicy(2, "England").seniorLimit, 25);
  assert.equal(getRegistrationPolicy(3, "England").seniorLimit, 22);
  assert.equal(getRegistrationPolicy(4, "England").nonHomegrownLimit, 14);
  const club = career.clubs.find(c => c.id === career.clubId)!;
  const base = { id: "senior", clubId: club.id, age: 21, dateOfBirth: "2004-12-31", overall: 65, position: "MID", squadLevel: "First team" } as Player;
  const young = { ...base, id: "young", dateOfBirth: "2005-01-01" };
  const keeper = { ...base, id: "keeper", position: "GK" as const };
  const withTier = (leagueId: string): Career => ({ ...career, clubs: career.clubs.map(c => c.id === club.id ? { ...c, country: "England", leagueId } : c),
    players: [base, young, keeper], playerLoans: [{ playerId: "young", loanClubId: club.id, status: "Active" } as NonNullable<Career["playerLoans"]>[number]] });
  assert.deepEqual(registrationContext(withTier("premier")).exempt.map(p => p.id), ["young"]);
  assert.deepEqual(registrationContext(withTier("championship")).exempt.map(p => p.id), []);
  assert.deepEqual(registrationContext(withTier("league-one")).exempt.map(p => p.id), ["young", "keeper"]);
  const championship = { ...registrationContext(withTier("championship")), selected: new Set<string>() };
  assert.equal(isRegisteredForLeague(young, championship), false, "incoming young loans cannot bypass registration");
  const premier = { ...registrationContext(withTier("premier")), selected: new Set<string>() };
  assert.equal(isRegisteredForLeague(base, premier), false, "a player aged 21 before the cutoff still needs registration");
  assert.equal(isRegisteredForLeague(young, premier), true);
});

test("Italian top-tier registration reserves club-trained places and uses the season age cutoff", () => {
  const club = { ...career.clubs.find(c => c.id === career.clubId)!, country: "Italy", leagueId: "italy-1" };
  assert.equal(getRegistrationPolicy(1, "Italy").clubTrainedTarget, 4);
  const players = Array.from({ length: 25 }, (_, i) => ({
    id: `italy-${i}`, clubId: club.id, age: 26, overall: 90 - i, position: "DEF",
    dateOfBirth: "2000-04-01", academyHistory: i < 4
      ? [0, 1, 2].map(n => ({ clubId: club.id, season: career.season - n - 5, age: 21 - n, squadLevel: "Academy", academyLevel: 1 })) : [],
  } as Player));
  const young = { ...players[0], id: "young", age: 23, dateOfBirth: "2003-12-31" };
  const exempt = { ...players[0], id: "exempt", age: 23, dateOfBirth: "2004-01-01" };
  const c = { ...career, clubs: career.clubs.map(x => x.id === club.id ? club : x), players: [...players, young, exempt] };
  const context = registrationContext(c);
  assert.ok(context.exempt.some(p => p.id === "exempt"));
  assert.ok(context.senior.some(p => p.id === "young"));
  assert.equal(saveRegistration(c, players.map(p => p.id)), c, "unqualified players cannot fill reserved places");
});

test("planning uses recorded evidence and preserves existing career", () => {
  const c = { ...career, fixtures: [], matchArchive: [], domesticCupFixtures: [], continentalFixtures: [] } as Career;
  assert.equal(getReviewActions(c), null);
  assert.equal(getSeasonPlan(c).fixtures.length, 0);
  assert.equal(getSquadNeeds(c).length, 4);
  const changed = applyReviewFocus(c, "Counter attack");
  assert.equal(changed.defensiveLine, 35);
  assert.notEqual(changed, c);
  assert.equal(saveRecruitmentPriorities(c, [{ position: "DEF", maxAge: 24, maxFee: 50000, note: "Cover" }]).recruitmentPrioritiesByClub?.[c.clubId]?.length, 1);
  assert.equal(saveRecruitmentPriorities(c, [{ position: "DEF", maxAge: 24, maxFee: -1, note: "" }]), c);
});

test("cash scenarios include scheduled instalments and remain finite", () => {
  const c = { ...career, transferInstallments: [{ id: "i", playerId: "p", playerName: "P", buyerClubId: career.clubId, sellerClubId: "other", installmentAmount: 1000, finalInstallmentAmount: 1200, installmentsRemaining: 2, nextDueDate: "2026-07-15" }] };
  const expected = forecastCash(c, "Expected");
  const optimistic = forecastCash(c, "Optimistic");
  assert.equal(expected.length, 12);
  assert.ok(expected.every(m => Number.isFinite(m.balance)));
  assert.ok(optimistic[11].balance >= expected[11].balance);
  const noPlan = forecastCash({ ...c, transferInstallments: [] }, "Expected");
  assert.equal(noPlan[11].balance - expected[11].balance, 2200);
});

test("cash forecast includes incoming and unsettled overdue instalments", () => {
  const base = { id: "i", playerId: "p", playerName: "P", buyerClubId: "other", sellerClubId: career.clubId,
    installmentAmount: 1000, finalInstallmentAmount: 1200, installmentsRemaining: 2, nextDueDate: "2026-07-15" };
  const c = { ...career, calendarDate: "2026-07-10", transferInstallments: [base] };
  const baseline = forecastCash({ ...c, transferInstallments: [] }, "Expected");
  const received = forecastCash(c, "Expected");
  assert.equal(received[11].balance - baseline[11].balance, 2200);
  const overdue = forecastCash({ ...c, transferInstallments: [{ ...base, installmentsRemaining: 1, nextDueDate: "2026-07-01" }] }, "Expected");
  assert.equal(overdue[0].balance - baseline[0].balance, 1200);
});

test("job applications wait for the board review date", () => {
  const vacancy = getManagerJobVacancies(career)[0];
  assert.ok(vacancy);
  const applied = applyForManagerJob(career, vacancy.id);
  assert.equal(applied.pendingJobInterview?.status, "under-review");
  assert.equal(startJobInterview(applied, vacancy.id), applied);
  assert.equal(reviewManagerApplications(applied, career.calendarDate ?? "2026-07-01"), applied);
  const reviewed = reviewManagerApplications(applied, applied.pendingJobInterview!.reviewDate!);
  assert.ok(["shortlisted", "not-shortlisted"].includes(reviewed.pendingJobInterview!.status));
});
