import test from "node:test";
import assert from "node:assert/strict";
import { appointAIManager, endAIManagerSpell, recordAIManagerResult, recordAIManagerSeason, retireAvailableAIManager, aiManagerHiringScore, assessAIManagerApproach } from "./ai-manager-careers";

const appointment = { id: "m1", name: "Morgan Reed", ability: 70, style: "Possession", clubId: "A", clubName: "A", season: 1, round: 1, wage: 1500 };
test("manager spells retain results, achievements and dismissal history across moves", () => {
  let record = appointAIManager(undefined, appointment);
  for (const result of ["win", "draw", "loss"] as const) record = recordAIManagerResult(record, result);
  record = recordAIManagerSeason(record, 1, "A", "Division", true, ["t1"], ["p1"]);
  record = recordAIManagerSeason(record, 1, "A", "Division", true, ["t1"], ["p1"]);
  record = endAIManagerSpell(record, 2, 8, "Dismissed");
  record = appointAIManager(record, { ...appointment, clubId: "B", clubName: "B", season: 3 });
  assert.equal(record.spells.length, 2);
  assert.deepEqual([record.spells[0].matches, record.spells[0].wins, record.spells[0].draws, record.spells[0].losses], [3, 1, 1, 1]);
  assert.equal(record.spells[0].promotions, 1);
  assert.equal(record.spells[0].titles.length, 1);
  assert.equal(record.spells[0].endReason, "Dismissed");
  assert.equal(record.spells[1].contractEndSeason, 6);
});

test("approaches account for ambition, results and compensation", () => {
  const input = { reputation: 75, clubReputation: 80, currentClubReputation: 65, wins: 16, matches: 25, wage: 2000, offeredWage: 2500, dismissed: 0, seed: .5 };
  assert.equal(assessAIManagerApproach(input).accepted, true);
  assert.equal(assessAIManagerApproach({ ...input, offeredWage: 1000 }).willing, false);
  assert.equal(assessAIManagerApproach({ ...input, clubReputation: 45 }).willing, false);
  assert.ok(aiManagerHiringScore(75, 15, 75, 75, true, 0) > aiManagerHiringScore(75, 15, 75, 75, false, 2));
  const employed = appointAIManager(undefined, appointment);
  assert.equal(retireAvailableAIManager(employed, 75, 5, 0).status, "Employed");
  assert.equal(retireAvailableAIManager(endAIManagerSpell(employed, 3, 1, "Dismissed"), 75, 5, 0).status, "Retired");
});

import { reviewAIManagerContract, renewAIManagerContract } from "./ai-manager-careers";

test("contract reviews renew successful managers and expire poor results only when due", () => {
  let record = appointAIManager(undefined, appointment);
  for (let i = 0; i < 20; i++) record = recordAIManagerResult(record, "win");
  const review = { season: 4, boardTrust: 85, position: 2, target: 4, clubReputation: 70, roll: .5 };
  assert.equal(reviewAIManagerContract(record, { ...review, season: 3 }).decision, "Continue");
  assert.equal(reviewAIManagerContract(record, review).decision, "Renew");
  const renewed = renewAIManagerContract(record, 4, 1700);
  assert.equal(renewed.spells[0].contractEndSeason, 7);
  assert.equal(renewed.spells[0].weeklyWage, 1700);
  assert.equal(record.spells[0].contractEndSeason, 4);
  assert.equal(reviewAIManagerContract(record, { ...review, boardTrust: 5, position: 20 }).decision, "Expire");
  assert.equal(reviewAIManagerContract(endAIManagerSpell(record, 4, 1, "Dismissed"), review).decision, "Continue");
});

test("manager results and hiring decisions remain consistent across repeated spells", () => {
  let record = appointAIManager(undefined, appointment);
  for (let season = 1; season <= 5; season++) {
    for (let match = 0; match < 20; match++) {
      record = recordAIManagerResult(record, match % 5 === 0 ? "loss" : match % 3 === 0 ? "draw" : "win");
    }
    record = recordAIManagerSeason(record, season, record.spells.at(-1)!.clubId, null, false, [], []);
    const spell = record.spells.at(-1)!;
    assert.equal(spell.matches, 20);
    assert.equal(spell.wins + spell.draws + spell.losses, 20);
    assert.ok(record.reputation >= 1 && record.reputation <= 99);
    record = endAIManagerSpell(record, season, 38, "Moved");
    assert.equal(recordAIManagerResult(record, "win"), record, "unemployed managers cannot record matches");
    record = appointAIManager(record, { ...appointment, clubId: "club-" + season, season: season + 1 });
  }
  assert.equal(record.spells.length, 6);
  const approach = { reputation: 70, clubReputation: 75, currentClubReputation: 60, wins: 15, matches: 25,
    wage: 2000, offeredWage: 2500, dismissed: 0, seed: .5 };
  assert.equal(assessAIManagerApproach({ ...approach, clubReputation: 95 }).willing, false);
  assert.equal(assessAIManagerApproach({ ...approach, offeredWage: 1500 }).willing, false);
});

import { aiVacancySearchReady } from "./ai-manager-careers";
import { rankManagerShortlist, managerMoveTerms } from "./ai-manager-careers";

test("manager release compensation reflects remaining contract and free status", () => {
  const terms = { currentWage: 3000, proposedWage: 4000, remainingSeasons: 2, employed: true };
  assert.deepEqual(managerMoveTerms(terms), { weeklyWage: 4000, compensation: 78000 });
  assert.equal(managerMoveTerms({ ...terms, employed: false }).compensation, 0);
  assert.equal(managerMoveTerms({ ...terms, remainingSeasons: 20 }).compensation, 156000);
  assert.equal(managerMoveTerms({ ...terms, remainingSeasons: 0 }).compensation, 12000);
});

test("board interviews rank tactical fit and track record with stable tie breaking", () => {
  const base = { ability: 72, experience: 12, reputation: 72, styleFit: false, previousDismissals: 0, wage: 2000, interviewRoll: .5 };
  const ranked = rankManagerShortlist([
    { ...base, id: "b", name: "B" }, { ...base, id: "a", name: "A" },
    { ...base, id: "fit", name: "Fit", styleFit: true },
    { ...base, id: "dismissed", name: "Dismissed", previousDismissals: 4 },
  ], 72);
  assert.deepEqual(ranked.map(candidate => candidate.id), ["fit", "a", "b", "dismissed"]);
  assert.ok(ranked[0].interview > ranked[1].interview);
  assert.equal(ranked[0].weeklyWage, 2000);
  assert.equal(rankManagerShortlist(Array.from({ length: 12 }, (_, i) => ({ ...base, id: String(i), name: String(i) })), 72).length, 5);
});
test("vacancy searches take time and remain deterministic", () => {
  for (const id of ["A", "B", "C"]) {
    assert.equal(aiVacancySearchReady(id, 1, 1), false);
    assert.equal(aiVacancySearchReady(id, 1, 5), true);
    assert.equal(aiVacancySearchReady(id, 1, 3), aiVacancySearchReady(id, 1, 3));
  }
});
