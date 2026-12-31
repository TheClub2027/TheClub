import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getTransferDemand, negotiateTransferOffer, advanceCareerDays } from "./game";

test("outgoing offers validate and retain conditional clauses through settlement", () => {
  const career = createCareer("Transfer Test", "WPR");
  // Test the clause settlement with a plausible destination. Willingness is
  // covered separately by recruitment-interest tests.
  const buyer = getClub(career);
  const player = career.players.find(p => p.age >= 30 && p.clubId && p.clubId !== career.clubId
    && p.value < 500_000 && career.clubs.some(c => c.id === p.clubId && c.leagueId === buyer.leagueId))!;
  const demand = getTransferDemand(career, player.id)!;
  buyer.transferBudget = demand.fee * 3 + 100_000;
  buyer.balance = buyer.transferBudget + demand.signingBonus + (demand.agentFee ?? 0);
  assert.equal(negotiateTransferOffer(career, player.id, { ...demand, sellOnPercent: 51 }).status, "rejected");
  const result = negotiateTransferOffer(career, player.id, { ...demand, performanceBonuses: [{ trigger: "Goals", threshold: 5, amount: 15_000 }], sellOnPercent: 15, milestoneAppearances: 10, milestoneFee: 50_000 });
  assert.equal(result.status, "accepted", result.message);
  const clause = result.career.transferContingencies?.find(item => item.playerId === player.id);
  assert.equal(clause?.sellOnPercent, 15);
  assert.equal(clause?.milestoneFee, 50_000);
  assert.equal(advanceCareerDays(result.career, 1).transferContingencies?.find(item => item.playerId === player.id)?.sellOnPercent, 15);
  const loaned = structuredClone(result.career);
  const loanPlayer = loaned.players.find(item => item.id === player.id)!;
  const loanClub = loaned.clubs.find(club => club.id !== buyer.id && club.id !== player.clubId)!;
  loanPlayer.clubId = loanClub.id;
  loaned.playerLoans ??= [];
  loaned.playerLoans.push({
    id: "test-loan", playerId: player.id, playerName: player.name,
    parentClubId: buyer.id, parentClubName: buyer.name,
    loanClubId: loanClub.id, loanClubName: loanClub.name,
    startSeason: loaned.season, startRound: loaned.round,
    endSeason: loaned.season + 1, endRound: 1,
    loanFee: 0, wageContributionPercent: 50, status: "Active"
  });
  loaned.transferHistory ??= [];
  loaned.transferHistory.push({ id: "loan-move", movementKind: "Loan", season: loaned.season, playerId: player.id, playerName: player.name, fromClubId: buyer.id, fromClubName: buyer.name, toClubId: loanClub.id, toClubName: loanClub.name, fee: 100_000, date: "Today" });
  const duringLoan = advanceCareerDays(loaned, 1);
  assert.equal(duringLoan.transferContingencies?.find(item => item.playerId === player.id)?.sellOnPercent, 15, "clauses survive a loan from the buyer");
  const noClauseLoan = structuredClone(loaned);
  noClauseLoan.transferContingencies = [];
  assert.equal(getClub(duringLoan, player.clubId!).balance, getClub(advanceCareerDays(noClauseLoan, 1), player.clubId!).balance, "a loan does not trigger a sell-on payment");
  const resale = structuredClone(duringLoan);
  resale.players.find(item => item.id === player.id)!.clubId = loanClub.id;
  resale.playerLoans = [];
  resale.transferHistory!.push({ id: "permanent-move", movementKind: "Transfer", season: resale.season, playerId: player.id, playerName: player.name, fromClubId: buyer.id, fromClubName: buyer.name, toClubId: loanClub.id, toClubName: loanClub.name, fee: 200_000, date: "Today" });
  const afterResale = advanceCareerDays(resale, 1);
  const noClauseResale = structuredClone(resale);
  noClauseResale.transferContingencies = [];
  assert.equal(getClub(afterResale, player.clubId!).balance, getClub(advanceCareerDays(noClauseResale, 1), player.clubId!).balance + 30_000, "permanent sale triggers the agreed percentage");
  assert.equal(afterResale.transferContingencies?.some(item => item.playerId === player.id), false);
  const completed = structuredClone(result.career);
  const signed = completed.players.find(item => item.id === player.id)!;
  const spell = signed.clubHistory!.filter(item => item.clubId === buyer.id).at(-1)!;
  spell.appearances += 10;
  spell.goals += 5;
  const seller = getClub(completed, player.clubId!);
  const before = seller.balance;
  const noClauseCompleted = structuredClone(completed);
  noClauseCompleted.transferContingencies = [];
  const settled = advanceCareerDays(completed, 1);
  assert.equal(getClub(settled, seller.id).balance, getClub(advanceCareerDays(noClauseCompleted, 1), seller.id).balance + 65_000);
  assert.equal(getClub(completed, seller.id).balance, before, "settlement preserves the previous snapshot");
  assert.equal(settled.transferContingencies?.find(item => item.playerId === player.id)?.milestonePaid, true);
  assert.deepEqual(completed.transferContingencies?.find(item => item.playerId === player.id)?.paidPerformanceBonuses, [], "settlement must not mutate the earlier bonus ledger");
  assert.deepEqual(settled.transferContingencies?.find(item => item.playerId === player.id)?.paidPerformanceBonuses, [0]);
});
