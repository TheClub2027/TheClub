import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, playMatchday, advanceCareerDays, normalizeCareer } from "./game";

test("appearance bonuses settle at full time and cannot be paid twice", () => {
  const career = createCareer("Settlement Test", "WPR");
  const buyer = getClub(career);
  const seller = career.clubs.find(c => c.id !== buyer.id)!;
  const player = career.players.find(p => p.id === career.lineup[0])!;
  const appearances = (player.clubHistory ?? []).filter(s => s.clubId === buyer.id).reduce((n,s) => n+s.appearances, 0);
  career.transferContingencies = [{id:"test-clause", playerId:player.id, buyerClubId:buyer.id, sellerClubId:seller.id,
    agreedDate:"2026-07-01", agreedSeason:career.season, startingAppearances:appearances,
    milestoneAppearances:1, milestoneFee:25000, milestonePaid:false, sellOnPercent:0}];
  const result = playMatchday(career, 741);
  // Matchday also changes club balances through gate receipts and expenses.
  // The managed buyer's ledger isolates the transfer payment.
  assert.ok(result.finance.some(entry => entry.label === "Appearance bonus · " + player.name && entry.amount === -25000));
  assert.equal(result.transferContingencies?.some(c => c.id === "test-clause") ?? false, false);
  assert.equal(getClub(career, seller.id).balance, seller.balance);
  const later = advanceCareerDays(result, 1);
  assert.equal(later.finance.filter(entry => entry.label === "Appearance bonus · " + player.name && entry.amount === -25000).length, 1);
});

test("a sold player can earn a season award bonus for the former buyer after departure", () => {
  const career = createCareer("Award settlement", "WPR");
  const buyer = getClub(career);
  const seller = career.clubs.find(c => c.id !== buyer.id)!;
  const destination = career.clubs.find(c => c.id !== buyer.id && c.id !== seller.id)!;
  const player = career.players.find(p => p.id === career.lineup[0])!;
  player.clubHistory = [{ clubId: buyer.id, clubName: buyer.name, country: buyer.country, fromSeason: career.season,
    toSeason: career.season, squadLevel: "First team", appearances: 12, goals: 2, assists: 1, cleanSheets: 0 }];
  player.clubId = destination.id;
  career.transferContingencies = [{ id: "award-clause", playerId: player.id, buyerClubId: buyer.id, sellerClubId: seller.id,
    agreedDate: "2026-07-01", agreedSeason: career.season, startingAppearances: 0, milestoneAppearances: 0,
    milestoneFee: 0, milestonePaid: false, sellOnPercent: 0, performanceBonuses: [{ trigger: "Player of the season", amount: 35000 }] }];
  const pending = normalizeCareer(career);
  assert.ok(pending.transferContingencies?.some(c => c.id === "award-clause"));
  pending.awardHistory = [{ id: "award", season: career.season, award: "Player of the Season", leagueId: buyer.leagueId,
    leagueName: "League", playerId: player.id, playerName: player.name, clubId: buyer.id, clubName: buyer.name,
    appearances: 12, goals: 2, assists: 1, cleanSheets: 0, performanceScore: 80 }];
  const settled = normalizeCareer(pending);
  assert.equal(settled.transferContingencies?.some(c => c.id === "award-clause"), false);
  assert.equal(settled.finance.filter(e => e.label === "Player of the season transfer bonus · " + player.name && e.amount === -35000).length, 1);
  assert.equal(normalizeCareer(settled).finance.filter(e => e.amount === -35000).length, 1);
});
